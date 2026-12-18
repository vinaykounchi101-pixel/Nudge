export const MAX_CREW_SLOTS = 3 as const;

export type AgentRole = "planner" | "builder" | "reviewer";

export type AgentState =
  | "idle"
  | "thinking"
  | "working"
  | "waiting"
  | "blocked"
  | "done";

export type AgentMood = "neutral" | "happy";

export interface CrewPoint {
  x: number;
  y: number;
}

export interface CrewBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CrewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CrewPlanStep {
  id: string;
  label: string;
  role: AgentRole;
  done: boolean;
  targetSelector?: string;
}

export interface CrewBot {
  id: string;
  slot: 0 | 1 | 2;
  name: string;
  role: AgentRole;
  shapeId: string;
  color: string;
  eyeColor: string;
  preferredMood: AgentMood;
  mood: AgentMood;
  state: AgentState;
  paused: boolean;
  statusText: string;
  currentTask: string | null;
  planSteps: CrewPlanStep[];
  targetSelector: string | null;
  blockedQuestion: string | null;
  position: CrewPoint;
  targetPosition: CrewPoint;
  yaw: number;
  lookAt: { x: number; y: number } | null;
  idleSince: number;
  waitingUntil: number | null;
  nextWanderAt: number;
  doneAt: number | null;
}

export type CrewSlots = [CrewBot | null, CrewBot | null, CrewBot | null];

export interface HandoffArc {
  id: string;
  fromBotId: string;
  toBotId: string;
  label: string;
  createdAt: number;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  botId: string;
  botName: string;
  botShapeId: string;
  botColor: string;
  role: AgentRole;
  step: string;
  result: string;
  status: "info" | "success" | "blocked";
}

export interface CreateBotInput {
  name: string;
  role: AgentRole;
  shapeId: string;
  color: string;
  eyeColor: string;
  preferredMood: AgentMood;
}

export interface CrewEngineState {
  slots: CrewSlots;
  activeTaskId: string | null;
  activeOwnerId: string | null;
  activePlan: CrewPlanStep[];
  handoff: HandoffArc | null;
  announcement: string;
  activityLog: ActivityEntry[];
  replaceRequired: boolean;
}
