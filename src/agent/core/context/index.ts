export interface ToolTraceEntry {
  toolName: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  status: "success" | "error";
  durationMs: number;
}

export interface AgentContext {
  userId: string;
  conversationId?: string;
  now: Date;
  timezone: string;
  onToolTrace?: (entry: ToolTraceEntry) => void;
}
