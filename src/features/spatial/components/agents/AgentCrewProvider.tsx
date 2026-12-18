"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createDefaultCrewState,
  reduceCrew,
  type CrewEvent,
} from "@/features/spatial/lib/agents/engine";
import {
  CREW_STORAGE_KEY,
  readCrewStorage,
  writeCrewStorage,
} from "@/features/spatial/lib/agents/storage";
import type {
  CreateBotInput,
  CrewBounds,
  CrewEngineState,
  CrewPlanStep,
  CrewPoint,
  CrewRect,
} from "@/features/spatial/lib/agents/types";
import type { LayoutTier } from "@/features/spatial/lib/spatial-math";

export interface NudgeToolOutcome {
  toolName: string;
  status: "running" | "success" | "error";
  requiresConfirmation?: boolean;
  taskTitle?: string;
}

function computeCrewBounds(
  tier: LayoutTier,
  width: number,
  height: number,
): CrewBounds {
  const padX = tier === "spatial" ? 20 : 24;
  const topY = tier === "spatial" ? 64 : 76;
  const bottomPad = tier === "spatial" ? 76 : 112;
  return {
    minX: padX,
    maxX: Math.max(padX + 120, width - padX - 68),
    minY: topY,
    maxY: Math.max(topY + 120, height - bottomPad),
  };
}

const crewListeners = new Set<() => void>();
let lastRawCrew: string | null | undefined = undefined;
let cachedCrew: CrewEngineState = createDefaultCrewState(0);
const SERVER_CREW_SNAPSHOT: CrewEngineState = createDefaultCrewState(0);

function subscribeCrew(cb: () => void): () => void {
  crewListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CREW_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    crewListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientCrewSnapshot(): CrewEngineState {
  if (typeof window === "undefined") return SERVER_CREW_SNAPSHOT;
  const raw = window.localStorage.getItem(CREW_STORAGE_KEY);
  if (raw === lastRawCrew && lastRawCrew !== undefined) {
    return cachedCrew;
  }
  lastRawCrew = raw;
  cachedCrew = readCrewStorage(Date.now());
  return cachedCrew;
}

function getServerCrewSnapshot(): CrewEngineState {
  return SERVER_CREW_SNAPSHOT;
}

function commitCrewEvent(event: CrewEvent, persist = true): CrewEngineState {
  const next = reduceCrew(getClientCrewSnapshot(), event);
  cachedCrew = next;
  if (persist) {
    writeCrewStorage(next);
    lastRawCrew = window.localStorage.getItem(CREW_STORAGE_KEY);
  }
  crewListeners.forEach((l) => l());
  return next;
}

export interface AgentCrewContextValue {
  crew: CrewEngineState;
  tier: LayoutTier;
  viewportWidth: number;
  viewportHeight: number;
  reducedMotion: boolean;
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
  activityOpen: boolean;
  setActivityOpen: (open: boolean) => void;
  selectedBotId: string | null;
  setSelectedBotId: (id: string | null) => void;
  createBot: (
    input: CreateBotInput,
    replaceBotId?: string,
  ) => { ok: boolean; replaceRequired: boolean };
  renameBot: (botId: string, name: string) => void;
  togglePauseBot: (botId: string) => void;
  removeBot: (botId: string) => void;
  clearActivity: () => void;
  dismissBlocked: () => void;
  registerChatFocus: (fn: (() => void) | null) => void;
  focusChatInput: () => void;
  beginNudgeRun: (prompt: string) => void;
  recordNudgeOutcomes: (outcomes: NudgeToolOutcome[], hadError?: boolean) => void;
}

const AgentCrewContext = createContext<AgentCrewContextValue | null>(null);

function describeToolStep(outcome: NudgeToolOutcome): string {
  const suffix = outcome.taskTitle ? ` "${outcome.taskTitle}"` : "";
  switch (outcome.toolName) {
    case "createTask":
      return `Create task${suffix}`;
    case "updateTask":
      return `Update task${suffix}`;
    case "completeTask":
      return `Complete task${suffix}`;
    case "deleteTask":
      return outcome.requiresConfirmation
        ? `Delete confirmation${suffix}`
        : `Delete task${suffix}`;
    case "getAllTasks":
      return "Fetch all tasks";
    case "getPendingTasks":
      return "Fetch pending tasks";
    case "getTaskById":
      return "Inspect task";
    default:
      return outcome.toolName;
  }
}

export function AgentCrewProvider({
  tier,
  viewportWidth,
  viewportHeight,
  reducedMotion,
  children,
}: {
  tier: LayoutTier;
  viewportWidth: number;
  viewportHeight: number;
  reducedMotion: boolean;
  children: ReactNode;
}) {
  const crew = useSyncExternalStore(
    subscribeCrew,
    getClientCrewSnapshot,
    getServerCrewSnapshot,
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null);
  const chatFocusRef = useRef<(() => void) | null>(null);

  const bounds = useMemo(
    () => computeCrewBounds(tier, viewportWidth, viewportHeight),
    [tier, viewportWidth, viewportHeight],
  );

  useEffect(() => {
    const runTick = () => {
      const avoidRects: CrewRect[] = [];
      if (typeof document !== "undefined") {
        const avoidEls = document.querySelectorAll("[data-agent-avoid]");
        avoidEls.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            avoidRects.push({
              x: r.left,
              y: r.top,
              width: r.width,
              height: r.height,
            });
          }
        });
      }
      const targetRects: Record<string, CrewPoint> = {};
      commitCrewEvent(
        {
          type: "TICK",
          now: Date.now(),
          bounds,
          reducedMotion,
          targetRects,
          avoidRects,
        },
        false,
      );
    };

    const rafId = window.requestAnimationFrame(runTick);
    const interval = window.setInterval(runTick, 1_600);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(interval);
    };
  }, [bounds, reducedMotion]);

  const createBot = useCallback(
    (input: CreateBotInput, replaceBotId?: string) => {
      const prev = getClientCrewSnapshot();
      const filled = prev.slots.filter(Boolean).length;
      if (filled >= 3 && !replaceBotId) {
        commitCrewEvent({ type: "CREATE_BOT", now: Date.now(), input }, false);
        return { ok: false, replaceRequired: true };
      }
      commitCrewEvent(
        {
          type: "CREATE_BOT",
          now: Date.now(),
          input,
          replaceBotId,
        },
        true,
      );
      return { ok: true, replaceRequired: false };
    },
    [],
  );

  const renameBot = useCallback((botId: string, name: string) => {
    commitCrewEvent({ type: "RENAME_BOT", botId, name }, true);
  }, []);

  const togglePauseBot = useCallback((botId: string) => {
    commitCrewEvent(
      { type: "TOGGLE_PAUSE_BOT", botId, now: Date.now() },
      true,
    );
  }, []);

  const removeBot = useCallback((botId: string) => {
    commitCrewEvent({ type: "REMOVE_BOT", botId }, true);
    setSelectedBotId((prev) => (prev === botId ? null : prev));
  }, []);

  const clearActivity = useCallback(() => {
    commitCrewEvent({ type: "CLEAR_ACTIVITY" }, true);
  }, []);

  const dismissBlocked = useCallback(() => {
    commitCrewEvent({ type: "DISMISS_BLOCKED", now: Date.now() }, false);
  }, []);

  const registerChatFocus = useCallback((fn: (() => void) | null) => {
    chatFocusRef.current = fn;
  }, []);

  const focusChatInput = useCallback(() => {
    chatFocusRef.current?.();
  }, []);

  const beginNudgeRun = useCallback((prompt: string) => {
    const clean = prompt.trim().slice(0, 64);
    const steps: CrewPlanStep[] = [
      { id: "step-plan", label: "Analyze request", role: "planner", done: false },
      { id: "step-exec", label: "Run Nudge Assistant", role: "builder", done: false },
    ];
    commitCrewEvent(
      {
        type: "START_TASK",
        now: Date.now(),
        taskTitle: clean || "Assistant request",
        steps,
      },
      true,
    );
  }, []);

  const recordNudgeOutcomes = useCallback(
    (outcomes: NudgeToolOutcome[], hadError = false) => {
      const now = Date.now();
      if (hadError || outcomes.some((o) => o.status === "error")) {
        commitCrewEvent(
          {
            type: "BLOCK_TASK",
            now,
            question: "Assistant tool or request failed. Check chat details.",
          },
          true,
        );
        return;
      }

      if (outcomes.length === 0) {
        commitCrewEvent(
          {
            type: "COMPLETE_STEP",
            now,
            stepIndex: 0,
            result: "Replied via Nudge Assistant",
          },
          true,
        );
        return;
      }

      const summary = outcomes
        .map((o) =>
          o.requiresConfirmation
            ? `${describeToolStep(o)} (pending confirmation)`
            : `${describeToolStep(o)} (verified)`,
        )
        .join(", ");

      commitCrewEvent(
        {
          type: "START_STEP",
          now,
          stepIndex: 1,
          statusText: summary,
        },
        false,
      );

      commitCrewEvent(
        {
          type: "COMPLETE_STEP",
          now: now + 10,
          stepIndex: 1,
          result: summary,
        },
        true,
      );
    },
    [],
  );

  const value = useMemo<AgentCrewContextValue>(
    () => ({
      crew,
      tier,
      viewportWidth,
      viewportHeight,
      reducedMotion,
      createOpen,
      setCreateOpen,
      activityOpen,
      setActivityOpen,
      selectedBotId,
      setSelectedBotId,
      createBot,
      renameBot,
      togglePauseBot,
      removeBot,
      clearActivity,
      dismissBlocked,
      registerChatFocus,
      focusChatInput,
      beginNudgeRun,
      recordNudgeOutcomes,
    }),
    [
      crew,
      tier,
      viewportWidth,
      viewportHeight,
      reducedMotion,
      createOpen,
      activityOpen,
      selectedBotId,
      createBot,
      renameBot,
      togglePauseBot,
      removeBot,
      clearActivity,
      dismissBlocked,
      registerChatFocus,
      focusChatInput,
      beginNudgeRun,
      recordNudgeOutcomes,
    ],
  );

  return (
    <AgentCrewContext.Provider value={value}>
      {children}
    </AgentCrewContext.Provider>
  );
}

export function useAgentCrew(): AgentCrewContextValue | null {
  return useContext(AgentCrewContext);
}
