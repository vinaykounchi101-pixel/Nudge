import {
  applySeparation,
  computeFacingYaw,
  computeLookAt,
  pickSafeWaypoint,
} from "./separation";
import {
  MAX_CREW_SLOTS,
  type ActivityEntry,
  type AgentRole,
  type CreateBotInput,
  type CrewBot,
  type CrewBounds,
  type CrewEngineState,
  type CrewPlanStep,
  type CrewPoint,
  type CrewRect,
  type CrewSlots,
} from "./types";

export const IDLE_WAITING_MS = 20_000;
export const WAITING_DURATION_MS = 5_000;
export const DONE_LINGER_MS = 3_000;
export const HANDOFF_ARC_MS = 1_400;
export const MAX_ACTIVITY_ENTRIES = 50;

export type CrewEvent =
  | {
      type: "CREATE_BOT";
      now: number;
      input: CreateBotInput;
      replaceBotId?: string;
    }
  | { type: "RENAME_BOT"; botId: string; name: string }
  | { type: "TOGGLE_PAUSE_BOT"; botId: string; now: number }
  | { type: "REMOVE_BOT"; botId: string }
  | {
      type: "START_TASK";
      now: number;
      taskId?: string;
      taskTitle: string;
      steps: CrewPlanStep[];
      targetPosition?: CrewPoint;
    }
  | {
      type: "START_STEP";
      now: number;
      stepIndex: number;
      targetSelector?: string;
      targetPosition?: CrewPoint;
      statusText?: string;
    }
  | {
      type: "COMPLETE_STEP";
      now: number;
      stepIndex: number;
      result: string;
      nextTargetPosition?: CrewPoint;
      nextTargetSelector?: string;
    }
  | {
      type: "BLOCK_TASK";
      now: number;
      question: string;
    }
  | { type: "DISMISS_BLOCKED"; now: number }
  | { type: "CLEAR_ACTIVITY" }
  | {
      type: "TICK";
      now: number;
      bounds: CrewBounds;
      reducedMotion: boolean;
      targetRects?: Record<string, CrewPoint>;
      avoidRects?: ReadonlyArray<CrewRect>;
    };

export function makeBotInstance(
  slot: 0 | 1 | 2,
  id: string,
  input: CreateBotInput,
  now: number,
): CrewBot {
  const defaultPoints: CrewPoint[] = [
    { x: 42, y: 580 },
    { x: 900, y: 580 },
    { x: 480, y: 610 },
  ];
  const pt = defaultPoints[slot]!;
  const cleanName = input.name.trim() || "Agent";
  return {
    id,
    slot,
    name: cleanName,
    role: input.role,
    shapeId: input.shapeId,
    color: input.color,
    eyeColor: input.eyeColor,
    preferredMood: input.preferredMood,
    mood: input.preferredMood,
    state: "idle",
    paused: false,
    statusText: `${cleanName} · Ready`,
    currentTask: null,
    planSteps: [],
    targetSelector: null,
    blockedQuestion: null,
    position: { ...pt },
    targetPosition: { ...pt },
    yaw: 0,
    lookAt: null,
    idleSince: now,
    waitingUntil: null,
    nextWanderAt: now + 6_000 + slot * 2_000,
    doneAt: null,
  };
}

export function createDefaultCrewState(now = Date.now()): CrewEngineState {
  const nova = makeBotInstance(
    0,
    "bot-nova",
    {
      name: "Nova",
      role: "planner",
      shapeId: "lightbulb",
      color: "#38bdf8",
      eyeColor: "#151515",
      preferredMood: "neutral",
    },
    now,
  );
  const bolt = makeBotInstance(
    1,
    "bot-bolt",
    {
      name: "Bolt",
      role: "builder",
      shapeId: "controller",
      color: "#ff6a1a",
      eyeColor: "#151515",
      preferredMood: "happy",
    },
    now,
  );

  return {
    slots: [nova, bolt, null],
    activeTaskId: null,
    activeOwnerId: null,
    activePlan: [],
    handoff: null,
    announcement: "",
    activityLog: [],
    replaceRequired: false,
  };
}

function appendLog(
  log: ActivityEntry[],
  entry: Omit<ActivityEntry, "id" | "timestamp">,
  now: number,
): ActivityEntry[] {
  const next: ActivityEntry = {
    id: `act-${now}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date(now).toISOString(),
    ...entry,
  };
  return [next, ...log].slice(0, MAX_ACTIVITY_ENTRIES);
}

export function pickBotForRole(
  slots: CrewSlots,
  role: AgentRole,
): CrewBot | null {
  const active = slots.filter((b): b is CrewBot => b !== null && !b.paused);
  return (
    active.find((b) => b.role === role) ??
    active.find((b) => b.role === "planner") ??
    active[0] ??
    null
  );
}

function updateSlot(
  slots: CrewSlots,
  botId: string | null,
  updater: (bot: CrewBot) => CrewBot,
): CrewSlots {
  if (!botId) return slots;
  return slots.map((b) => (b && b.id === botId ? updater(b) : b)) as CrewSlots;
}

function moveBotToward(
  bot: CrewBot,
  target: CrewPoint,
  targetSelector: string | null,
): CrewBot {
  const dx = target.x - bot.position.x;
  const dy = target.y - bot.position.y;
  return {
    ...bot,
    position: { ...target },
    targetPosition: { ...target },
    targetSelector,
    yaw: computeFacingYaw(dx, dy),
    lookAt: computeLookAt(bot.position, target),
  };
}

export function reduceCrew(
  state: CrewEngineState,
  event: CrewEvent,
): CrewEngineState {
  switch (event.type) {
    case "CREATE_BOT": {
      const filledCount = state.slots.filter(Boolean).length;
      let targetSlot: 0 | 1 | 2 | null = null;

      if (event.replaceBotId) {
        const idx = state.slots.findIndex((b) => b?.id === event.replaceBotId);
        if (idx >= 0) targetSlot = idx as 0 | 1 | 2;
      }
      if (targetSlot === null) {
        if (filledCount >= MAX_CREW_SLOTS) {
          return { ...state, replaceRequired: true };
        }
        const emptyIdx = state.slots.findIndex((b) => b === null);
        if (emptyIdx === -1) {
          return { ...state, replaceRequired: true };
        }
        targetSlot = emptyIdx as 0 | 1 | 2;
      }

      const id = `bot-${event.now}-${Math.random().toString(36).slice(2, 6)}`;
      const bot = makeBotInstance(targetSlot, id, event.input, event.now);
      const nextSlots = [...state.slots] as CrewSlots;
      nextSlots[targetSlot] = bot;

      return {
        ...state,
        slots: nextSlots,
        replaceRequired: false,
        announcement: `${bot.name} (${bot.role}) joined the crew.`,
        activityLog: appendLog(
          state.activityLog,
          {
            botId: bot.id,
            botName: bot.name,
            botShapeId: bot.shapeId,
            botColor: bot.color,
            role: bot.role,
            step: "Joined crew",
            result: `Assigned to slot ${targetSlot + 1}`,
            status: "info",
          },
          event.now,
        ),
      };
    }

    case "RENAME_BOT": {
      const cleaned = event.name.trim();
      if (!cleaned) return state;
      return {
        ...state,
        slots: updateSlot(state.slots, event.botId, (b) => ({
          ...b,
          name: cleaned,
          statusText: b.paused ? `${cleaned} · Paused` : `${cleaned} · Ready`,
        })),
        announcement: `Agent renamed to ${cleaned}.`,
      };
    }

    case "TOGGLE_PAUSE_BOT": {
      const target = state.slots.find((b) => b?.id === event.botId);
      if (!target) return state;
      const nextPaused = !target.paused;
      return {
        ...state,
        slots: updateSlot(state.slots, event.botId, (b) => ({
          ...b,
          paused: nextPaused,
          state: nextPaused ? "idle" : b.state,
          statusText: nextPaused
            ? `${b.name} · Paused`
            : `${b.name} · Resumed`,
          idleSince: event.now,
        })),
        announcement: `${target.name} ${nextPaused ? "paused" : "resumed"}.`,
      };
    }

    case "REMOVE_BOT": {
      const target = state.slots.find((b) => b?.id === event.botId);
      if (!target) return state;
      const nextSlots = state.slots.map((b) =>
        b?.id === event.botId ? null : b,
      ) as CrewSlots;
      return {
        ...state,
        slots: nextSlots,
        replaceRequired: false,
        announcement: `${target.name} removed from crew.`,
      };
    }

    case "START_TASK": {
      const planner = pickBotForRole(state.slots, "planner");
      if (!planner) return state;
      const steps = event.steps.map((s) => ({ ...s, done: false }));
      const nextSlots = updateSlot(state.slots, planner.id, (b) => {
        const moved = event.targetPosition
          ? moveBotToward(b, event.targetPosition, null)
          : b;
        return {
          ...moved,
          state: "thinking",
          mood: "neutral",
          currentTask: event.taskTitle,
          planSteps: steps,
          blockedQuestion: null,
          statusText: `${b.name} · Planning "${event.taskTitle}"`,
          waitingUntil: null,
        };
      });

      return {
        ...state,
        slots: nextSlots,
        activeTaskId: event.taskId ?? `task-${event.now}`,
        activeOwnerId: planner.id,
        activePlan: steps,
        handoff: null,
        announcement: `${planner.name} is thinking about ${event.taskTitle}.`,
        activityLog: appendLog(
          state.activityLog,
          {
            botId: planner.id,
            botName: planner.name,
            botShapeId: planner.shapeId,
            botColor: planner.color,
            role: planner.role,
            step: `Planning: ${event.taskTitle}`,
            result: `${steps.length} step${steps.length === 1 ? "" : "s"} queued`,
            status: "info",
          },
          event.now,
        ),
      };
    }

    case "START_STEP": {
      const step = state.activePlan[event.stepIndex];
      if (!step) return state;
      const assignee = pickBotForRole(state.slots, step.role);
      if (!assignee) return state;

      const prevOwnerId = state.activeOwnerId;
      const handoff =
        prevOwnerId && prevOwnerId !== assignee.id
          ? {
              id: `handoff-${event.now}`,
              fromBotId: prevOwnerId,
              toBotId: assignee.id,
              label: step.label,
              createdAt: event.now,
            }
          : null;

      let nextSlots = state.slots;
      if (prevOwnerId && prevOwnerId !== assignee.id) {
        nextSlots = updateSlot(nextSlots, prevOwnerId, (b) => ({
          ...b,
          state: "idle",
          statusText: `${b.name} · Handed off`,
          idleSince: event.now,
        }));
      }

      nextSlots = updateSlot(nextSlots, assignee.id, (b) => {
        const moved = event.targetPosition
          ? moveBotToward(
              b,
              event.targetPosition,
              event.targetSelector ?? step.targetSelector ?? null,
            )
          : {
              ...b,
              targetSelector: event.targetSelector ?? step.targetSelector ?? null,
            };
        return {
          ...moved,
          state: "working",
          mood: b.preferredMood,
          currentTask: step.label,
          planSteps: state.activePlan,
          blockedQuestion: null,
          statusText: event.statusText ?? `${b.name} · ${step.label}`,
          waitingUntil: null,
        };
      });

      return {
        ...state,
        slots: nextSlots,
        activeOwnerId: assignee.id,
        handoff,
        announcement: `${assignee.name} is working: ${step.label}.`,
      };
    }

    case "COMPLETE_STEP": {
      const nextPlan = state.activePlan.map((s, idx) =>
        idx === event.stepIndex ? { ...s, done: true } : s,
      );
      const completedStep = nextPlan[event.stepIndex];
      const allDone = nextPlan.length > 0 && nextPlan.every((s) => s.done);
      const owner = state.slots.find((b) => b?.id === state.activeOwnerId);
      let nextSlots = updateSlot(state.slots, state.activeOwnerId, (b) => ({
        ...b,
        planSteps: nextPlan,
        state: allDone ? "done" : b.state,
        mood: allDone ? "happy" : b.mood,
        statusText: allDone ? `${b.name} · Done` : `${b.name} · Verified`,
        doneAt: allDone ? event.now : b.doneAt,
        idleSince: event.now,
        targetSelector: allDone ? null : b.targetSelector,
      }));

      let reviewerHandoff = state.handoff;
      if (allDone) {
        const reviewer = pickBotForRole(nextSlots, "reviewer");
        if (reviewer && owner && reviewer.id !== owner.id) {
          reviewerHandoff = {
            id: `handoff-done-${event.now}`,
            fromBotId: owner.id,
            toBotId: reviewer.id,
            label: "Verified",
            createdAt: event.now,
          };
          nextSlots = updateSlot(nextSlots, owner.id, (b) => ({
            ...b,
            state: "idle",
            statusText: `${b.name} · Ready`,
            doneAt: null,
            targetSelector: null,
          }));
          nextSlots = updateSlot(nextSlots, reviewer.id, (b) => ({
            ...b,
            state: "done",
            mood: "happy",
            planSteps: nextPlan,
            statusText: `${b.name} · Verified`,
            doneAt: event.now,
            idleSince: event.now,
          }));
        }
      }

      const logBot = owner;
      return {
        ...state,
        slots: nextSlots,
        activePlan: nextPlan,
        handoff: reviewerHandoff,
        announcement: allDone
          ? `${completedStep?.label ?? "Task"} completed.`
          : `${completedStep?.label ?? "Step"} verified.`,
        activityLog: logBot
          ? appendLog(
              state.activityLog,
              {
                botId: logBot.id,
                botName: logBot.name,
                botShapeId: logBot.shapeId,
                botColor: logBot.color,
                role: logBot.role,
                step: completedStep?.label ?? "Completed step",
                result: event.result,
                status: "success",
              },
              event.now,
            )
          : state.activityLog,
      };
    }

    case "BLOCK_TASK": {
      const owner =
        state.slots.find((b) => b?.id === state.activeOwnerId) ??
        pickBotForRole(state.slots, "planner");
      if (!owner) return state;

      const nextSlots = updateSlot(state.slots, owner.id, (b) => ({
        ...b,
        state: "blocked",
        mood: "neutral",
        blockedQuestion: event.question,
        statusText: `${b.name} · Needs clarification`,
      }));

      return {
        ...state,
        slots: nextSlots,
        activeOwnerId: owner.id,
        handoff: null,
        announcement: `${owner.name} is blocked: ${event.question}`,
        activityLog: appendLog(
          state.activityLog,
          {
            botId: owner.id,
            botName: owner.name,
            botShapeId: owner.shapeId,
            botColor: owner.color,
            role: owner.role,
            step: "Clarification required",
            result: event.question,
            status: "blocked",
          },
          event.now,
        ),
      };
    }

    case "DISMISS_BLOCKED": {
      return {
        ...state,
        slots: state.slots.map((b) =>
          b && b.state === "blocked"
            ? {
                ...b,
                state: "idle",
                blockedQuestion: null,
                statusText: `${b.name} · Ready`,
                idleSince: event.now,
              }
            : b,
        ) as CrewSlots,
      };
    }

    case "CLEAR_ACTIVITY": {
      return { ...state, activityLog: [] };
    }

    case "TICK": {
      const avoid = event.avoidRects ?? [];
      const pinned = new Set<string>();
      const nextHandoff =
        state.handoff && event.now - state.handoff.createdAt > HANDOFF_ARC_MS
          ? null
          : state.handoff;

      let nextSlots = state.slots.map((bot, idx) => {
        if (!bot) return null;
        if (bot.paused) return bot;

        if (
          bot.state === "done" &&
          bot.doneAt !== null &&
          event.now - bot.doneAt >= DONE_LINGER_MS
        ) {
          return {
            ...bot,
            state: "idle" as const,
            mood: bot.preferredMood,
            doneAt: null,
            currentTask: null,
            planSteps: [],
            targetSelector: null,
            statusText: `${bot.name} · Ready`,
            idleSince: event.now,
          };
        }

        if (
          bot.state === "idle" &&
          event.now - bot.idleSince >= IDLE_WAITING_MS
        ) {
          return {
            ...bot,
            state: "waiting" as const,
            waitingUntil: event.now + WAITING_DURATION_MS,
            statusText: `${bot.name} · Waiting`,
          };
        }

        if (
          bot.state === "waiting" &&
          bot.waitingUntil !== null &&
          event.now >= bot.waitingUntil
        ) {
          return {
            ...bot,
            state: "idle" as const,
            waitingUntil: null,
            idleSince: event.now,
            statusText: `${bot.name} · Ready`,
          };
        }

        if (
          bot.targetSelector &&
          event.targetRects &&
          event.targetRects[bot.targetSelector]
        ) {
          pinned.add(bot.id);
          return moveBotToward(
            bot,
            event.targetRects[bot.targetSelector]!,
            bot.targetSelector,
          );
        }

        if (
          !event.reducedMotion &&
          (bot.state === "idle" || bot.state === "waiting") &&
          event.now >= bot.nextWanderAt
        ) {
          const wp = pickSafeWaypoint(
            event.bounds,
            avoid,
            Math.floor(event.now / 1000) + idx * 3,
          );
          const moved = moveBotToward(bot, wp, null);
          return {
            ...moved,
            nextWanderAt: event.now + 7_000 + idx * 2_000,
          };
        }

        return bot;
      }) as CrewSlots;

      const activeBots = nextSlots.filter((b): b is CrewBot => b !== null);
      if (activeBots.length > 1) {
        const separated = applySeparation(
          activeBots.map((b) => ({
            id: b.id,
            x: b.position.x,
            y: b.position.y,
          })),
          84,
          event.bounds,
          pinned,
        );
        nextSlots = nextSlots.map((b) =>
          b && separated[b.id]
            ? { ...b, position: separated[b.id]! }
            : b,
        ) as CrewSlots;
      }

      return {
        ...state,
        slots: nextSlots,
        handoff: nextHandoff,
      };
    }
  }
}
