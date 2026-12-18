import { describe, expect, it } from "vitest";
import {
  IDLE_WAITING_MS,
  createDefaultCrewState,
  reduceCrew,
} from "@/features/spatial/lib/agents/engine";
import {
  applySeparation,
  pickSafeWaypoint,
} from "@/features/spatial/lib/agents/separation";
import {
  clampTilt,
  DEPTH,
  resolveLayoutTier,
} from "@/features/spatial/lib/spatial-math";

describe("spatial-math", () => {
  it("resolves layout tiers across all required responsive viewports", () => {
    expect(resolveLayoutTier(1440, 900)).toBe("spatial");
    expect(resolveLayoutTier(1280, 800)).toBe("spatial");
    expect(resolveLayoutTier(1024, 768)).toBe("spatial");
    expect(resolveLayoutTier(820, 1180)).toBe("tablet");
    expect(resolveLayoutTier(390, 844)).toBe("mobile");
    expect(resolveLayoutTier(360, 800)).toBe("mobile");
  });

  it("clamps tilt angles safely and handles non-finite inputs", () => {
    expect(clampTilt(12, 4.5)).toBe(4.5);
    expect(clampTilt(-12, 4.5)).toBe(-4.5);
    expect(clampTilt(2.2, 4.5)).toBe(2.2);
    expect(clampTilt(Number.NaN, 4.5)).toBe(0);
  });

  it("defines distinct depth layers from room to foreground", () => {
    expect(DEPTH.room).toBeLessThan(DEPTH.window);
    expect(DEPTH.window).toBe(0);
    expect(DEPTH.messages).toBeGreaterThan(DEPTH.window);
    expect(DEPTH.leftRail).toBeGreaterThan(DEPTH.messages);
  });
});

describe("agent-crew engine & separation", () => {
  it("initializes with Nova (planner), Bolt (builder), and 1 empty slot", () => {
    const state = createDefaultCrewState(1000);
    expect(state.slots[0]?.name).toBe("Nova");
    expect(state.slots[0]?.role).toBe("planner");
    expect(state.slots[1]?.name).toBe("Bolt");
    expect(state.slots[1]?.role).toBe("builder");
    expect(state.slots[2]).toBeNull();
  });

  it("enforces the 3-agent limit and supports replacement, rename, pause, and remove", () => {
    let state = createDefaultCrewState(1000);
    state = reduceCrew(state, {
      type: "CREATE_BOT",
      now: 2000,
      input: {
        name: "Echo",
        role: "reviewer",
        shapeId: "sprout",
        color: "#22c55e",
        eyeColor: "#151515",
        preferredMood: "happy",
      },
    });
    expect(state.slots[2]?.name).toBe("Echo");
    expect(state.replaceRequired).toBe(false);

    // 4th create without replaceBotId flags replaceRequired
    const blocked = reduceCrew(state, {
      type: "CREATE_BOT",
      now: 3000,
      input: {
        name: "Spark",
        role: "builder",
        shapeId: "mug",
        color: "#a855f7",
        eyeColor: "#ffffff",
        preferredMood: "neutral",
      },
    });
    expect(blocked.replaceRequired).toBe(true);

    // Replace slot 2
    const replaced = reduceCrew(state, {
      type: "CREATE_BOT",
      now: 3100,
      replaceBotId: state.slots[2]!.id,
      input: {
        name: "Spark",
        role: "builder",
        shapeId: "mug",
        color: "#a855f7",
        eyeColor: "#ffffff",
        preferredMood: "neutral",
      },
    });
    expect(replaced.slots[2]?.name).toBe("Spark");

    const renamed = reduceCrew(replaced, {
      type: "RENAME_BOT",
      botId: replaced.slots[2]!.id,
      name: "Sparky",
    });
    expect(renamed.slots[2]?.name).toBe("Sparky");

    const paused = reduceCrew(renamed, {
      type: "TOGGLE_PAUSE_BOT",
      botId: renamed.slots[2]!.id,
      now: 3200,
    });
    expect(paused.slots[2]?.paused).toBe(true);

    const removed = reduceCrew(paused, {
      type: "REMOVE_BOT",
      botId: paused.slots[2]!.id,
    });
    expect(removed.slots[2]).toBeNull();
  });

  it("transitions through thinking -> working -> done -> blocked and waiting", () => {
    let state = createDefaultCrewState(1000);
    state = reduceCrew(state, {
      type: "START_TASK",
      now: 2000,
      taskTitle: "Check schedule",
      steps: [
        { id: "s1", label: "Plan", role: "planner", done: false },
        { id: "s2", label: "Run tool", role: "builder", done: false },
      ],
    });
    expect(state.slots[0]?.state).toBe("thinking");

    state = reduceCrew(state, { type: "START_STEP", now: 2100, stepIndex: 1 });
    expect(state.slots[1]?.state).toBe("working");
    expect(state.handoff?.fromBotId).toBe("bot-nova");
    expect(state.handoff?.toBotId).toBe("bot-bolt");

    state = reduceCrew(state, {
      type: "COMPLETE_STEP",
      now: 2200,
      stepIndex: 1,
      result: "Verified",
    });
    expect(state.slots[1]?.state).toBe("working");

    state = reduceCrew(state, {
      type: "COMPLETE_STEP",
      now: 2300,
      stepIndex: 0,
      result: "Done",
    });
    expect(state.slots[0]?.state).toBe("done");
    expect(state.slots[1]?.state).toBe("idle");

    state = reduceCrew(state, {
      type: "BLOCK_TASK",
      now: 2400,
      question: "Which task?",
    });
    expect(state.slots[1]?.state).toBe("blocked");

    const idleBase = createDefaultCrewState(0);
    const waitingState = reduceCrew(idleBase, {
      type: "TICK",
      now: IDLE_WAITING_MS + 100,
      bounds: { minX: 20, maxX: 1200, minY: 64, maxY: 800 },
      reducedMotion: true,
    });
    expect(waitingState.slots[0]?.state).toBe("waiting");
  });

  it("separates overlapping bots and picks safe perimeter waypoints", () => {
    const bounds = { minX: 20, maxX: 1000, minY: 64, maxY: 700 };
    const separated = applySeparation(
      [
        { id: "a", x: 100, y: 100 },
        { id: "b", x: 110, y: 100 },
      ],
      84,
      bounds,
    );
    const dist = Math.hypot(
      separated.b!.x - separated.a!.x,
      separated.b!.y - separated.a!.y,
    );
    expect(dist).toBeGreaterThanOrEqual(83);

    const wp = pickSafeWaypoint(
      bounds,
      [{ x: 120, y: 100, width: 420, height: 500 }],
      0,
    );
    expect(wp.x).toBeGreaterThanOrEqual(bounds.minX);
    expect(wp.y).toBeGreaterThanOrEqual(bounds.minY);
  });
});
