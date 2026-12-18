import {
  MAX_ACTIVITY_ENTRIES,
  createDefaultCrewState,
  makeBotInstance,
} from "./engine";
import {
  MAX_CREW_SLOTS,
  type ActivityEntry,
  type AgentMood,
  type AgentRole,
  type CrewBot,
  type CrewEngineState,
  type CrewSlots,
} from "./types";

export const CREW_STORAGE_KEY = "nudge:spatial:agent-crew:v1";
const CREW_STORAGE_VERSION = 1;

interface PersistedBotConfig {
  id: string;
  slot: 0 | 1 | 2;
  name: string;
  role: AgentRole;
  shapeId: string;
  color: string;
  eyeColor: string;
  preferredMood: AgentMood;
  paused: boolean;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function isValidRole(val: unknown): val is AgentRole {
  return val === "planner" || val === "builder" || val === "reviewer";
}

function isValidMood(val: unknown): val is AgentMood {
  return val === "neutral" || val === "happy";
}

function hydrateBot(
  raw: unknown,
  fallbackSlot: 0 | 1 | 2,
  now: number,
): CrewBot | null {
  if (!isRecord(raw) || typeof raw.name !== "string") return null;
  const slot =
    raw.slot === 0 || raw.slot === 1 || raw.slot === 2
      ? raw.slot
      : fallbackSlot;
  const id =
    typeof raw.id === "string" && raw.id
      ? raw.id
      : `bot-migrated-${slot}`;
  const bot = makeBotInstance(
    slot,
    id,
    {
      name: raw.name,
      role: isValidRole(raw.role) ? raw.role : "builder",
      shapeId: typeof raw.shapeId === "string" ? raw.shapeId : "controller",
      color: typeof raw.color === "string" ? raw.color : "#ff6a1a",
      eyeColor: typeof raw.eyeColor === "string" ? raw.eyeColor : "#151515",
      preferredMood: isValidMood(raw.preferredMood)
        ? raw.preferredMood
        : "neutral",
    },
    now,
  );
  if (raw.paused === true) {
    bot.paused = true;
    bot.statusText = `${bot.name} · Paused`;
  }
  return bot;
}

function parseActivity(raw: unknown): ActivityEntry | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.id !== "string" ||
    typeof raw.timestamp !== "string" ||
    typeof raw.botId !== "string" ||
    typeof raw.botName !== "string" ||
    !isValidRole(raw.role) ||
    typeof raw.step !== "string" ||
    typeof raw.result !== "string"
  ) {
    return null;
  }
  const status =
    raw.status === "success" || raw.status === "blocked" ? raw.status : "info";
  return {
    id: raw.id,
    timestamp: raw.timestamp,
    botId: raw.botId,
    botName: raw.botName,
    botShapeId: typeof raw.botShapeId === "string" ? raw.botShapeId : "mug",
    botColor: typeof raw.botColor === "string" ? raw.botColor : "#38bdf8",
    role: raw.role,
    step: raw.step,
    result: raw.result,
    status,
  };
}

export function readCrewStorage(now = Date.now()): CrewEngineState {
  if (typeof window === "undefined") return createDefaultCrewState(now);
  try {
    const raw = window.localStorage.getItem(CREW_STORAGE_KEY);
    if (!raw) return createDefaultCrewState(now);
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return createDefaultCrewState(now);

    if (
      parsed.version !== CREW_STORAGE_VERSION ||
      !Array.isArray(parsed.slots)
    ) {
      return createDefaultCrewState(now);
    }

    const slots: CrewSlots = [null, null, null];
    for (let i = 0; i < MAX_CREW_SLOTS; i++) {
      const item = parsed.slots[i];
      slots[i] = item ? hydrateBot(item, i as 0 | 1 | 2, now) : null;
    }

    const activityLog = Array.isArray(parsed.activityLog)
      ? parsed.activityLog
          .map(parseActivity)
          .filter((a): a is ActivityEntry => a !== null)
          .slice(0, MAX_ACTIVITY_ENTRIES)
      : [];

    return {
      ...createDefaultCrewState(now),
      slots,
      activityLog,
    };
  } catch {
    return createDefaultCrewState(now);
  }
}

export function writeCrewStorage(state: CrewEngineState): void {
  if (typeof window === "undefined") return;
  try {
    const serializedSlots: Array<PersistedBotConfig | null> = state.slots.map(
      (b) =>
        b
          ? {
              id: b.id,
              slot: b.slot,
              name: b.name,
              role: b.role,
              shapeId: b.shapeId,
              color: b.color,
              eyeColor: b.eyeColor,
              preferredMood: b.preferredMood,
              paused: b.paused,
            }
          : null,
    );
    window.localStorage.setItem(
      CREW_STORAGE_KEY,
      JSON.stringify({
        version: CREW_STORAGE_VERSION,
        slots: serializedSlots,
        activityLog: state.activityLog.slice(0, MAX_ACTIVITY_ENTRIES),
      }),
    );
  } catch {
    // Ignore storage quota or private-browsing failures silently
  }
}
