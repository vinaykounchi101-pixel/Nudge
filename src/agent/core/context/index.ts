import type { RecognitionResult } from "@/agent/multilingual/recognition";
import type { VoiceLanguage } from "@/validation/voice.schema";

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
  preferredVoiceLanguage?: VoiceLanguage;
  recognition?: RecognitionResult;
  onToolTrace?: (entry: ToolTraceEntry) => void;
}
