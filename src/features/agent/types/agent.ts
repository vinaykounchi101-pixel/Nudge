import type { VoiceLanguage, VoiceStyle } from "@/validation/voice.schema";

export type { VoiceLanguage, VoiceStyle };

export interface AgentSettingsDto {
  enabled: boolean;
  voiceLanguage: VoiceLanguage;
  voiceAutoSend: boolean;
  voiceTtsEnabled: boolean;
  voiceStyle: VoiceStyle;
  updatedAt: string | null;
}

export interface AgentSettingsPatchInput {
  enabled?: boolean;
  voiceLanguage?: VoiceLanguage;
  voiceAutoSend?: boolean;
  voiceTtsEnabled?: boolean;
  voiceStyle?: VoiceStyle;
}

export interface VoiceTranscribeResponse {
  transcript: string;
  detectedLanguage: VoiceLanguage;
  confidence: "high" | "medium" | "low";
  provider: string;
}

export interface VoiceSynthesizeResponse {
  audioBase64: string;
  mimeType: string;
  voiceName: string;
  language: VoiceLanguage;
  provider: string;
}

export interface ConversationDto {
  id: string;
  userId: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredMessageDto {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  parts: unknown[];
  createdAt: string;
}

export interface ToolCallLogDto {
  id: string;
  userId: string;
  conversationId: string | null;
  messageId: string | null;
  stepIndex: number;
  toolName: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  status: string;
  durationMs: number;
  createdAt: string;
}

export type PersistedConfirmationStatus =
  "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

export interface ConversationConfirmationDto {
  id: string;
  status: PersistedConfirmationStatus;
  actionType: string;
  expiresAt: string;
  resolvedAt: string | null;
}

export interface ConfirmationActionResult {
  confirmation: {
    id: string;
    status: PersistedConfirmationStatus;
    resolvedAt: string | null;
  };
  deletedTaskId?: string;
  title?: string;
}
