import type {
  AgentSettingsDto,
  AgentSettingsPatchInput,
  ConfirmationActionResult,
  ConversationConfirmationDto,
  ConversationDto,
  StoredMessageDto,
  ToolCallLogDto,
  VoiceLanguage,
  VoiceStyle,
  VoiceSynthesizeResponse,
  VoiceTranscribeResponse,
} from "@/features/agent/types/agent";

export class AgentApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "AgentApiError";
    this.code = code;
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let code = "INTERNAL";
    let message = `Request failed (${response.status}).`;
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (body.error?.code) code = body.error.code;
      if (body.error?.message) message = body.error.message;
    } catch {
      // Ignore invalid JSON error bodies
    }
    throw new AgentApiError(code, message, response.status);
  }
  return (await response.json()) as T;
}

export async function fetchAgentSettings(): Promise<AgentSettingsDto> {
  const res = await fetch("/api/agent/settings", { cache: "no-store" });
  return parseJsonOrThrow<AgentSettingsDto>(res);
}

export async function updateAgentSettings(
  input: boolean | AgentSettingsPatchInput,
): Promise<AgentSettingsDto> {
  const payload = typeof input === "boolean" ? { enabled: input } : input;
  const res = await fetch("/api/agent/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AgentSettingsDto>(res);
}

export async function transcribeVoiceAudio(input: {
  audioBlob: Blob;
  languageHint: VoiceLanguage;
}): Promise<VoiceTranscribeResponse> {
  const formData = new FormData();
  formData.append("audio", input.audioBlob, "recording.webm");
  formData.append("languageHint", input.languageHint);

  const res = await fetch("/api/voice/transcribe", {
    method: "POST",
    body: formData,
  });
  return parseJsonOrThrow<VoiceTranscribeResponse>(res);
}

export async function synthesizeVoiceSpeech(
  input: {
    text: string;
    language: VoiceLanguage;
    voiceStyle: VoiceStyle;
  },
  signal?: AbortSignal,
): Promise<VoiceSynthesizeResponse> {
  const res = await fetch("/api/voice/synthesize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  return parseJsonOrThrow<VoiceSynthesizeResponse>(res);
}

export async function fetchConversations(): Promise<ConversationDto[]> {
  const res = await fetch("/api/conversations", { cache: "no-store" });
  const data = await parseJsonOrThrow<{ conversations: ConversationDto[] }>(
    res,
  );
  return data.conversations;
}

export async function fetchConversationDetail(id: string): Promise<{
  conversation: ConversationDto;
  messages: StoredMessageDto[];
  confirmations?: ConversationConfirmationDto[];
}> {
  const res = await fetch(`/api/conversations/${id}`, { cache: "no-store" });
  return parseJsonOrThrow<{
    conversation: ConversationDto;
    messages: StoredMessageDto[];
    confirmations?: ConversationConfirmationDto[];
  }>(res);
}

export async function createConversation(
  title?: string,
): Promise<ConversationDto> {
  const res = await fetch("/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(title ? { title } : {}),
  });
  const data = await parseJsonOrThrow<{ conversation: ConversationDto }>(res);
  return data.conversation;
}

export async function renameConversation(
  id: string,
  title: string,
): Promise<ConversationDto> {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  const data = await parseJsonOrThrow<{ conversation: ConversationDto }>(res);
  return data.conversation;
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    await parseJsonOrThrow<never>(res);
  }
}

export async function fetchConversationTrace(
  id: string,
): Promise<ToolCallLogDto[]> {
  const res = await fetch(`/api/conversations/${id}/trace`, {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<{ logs: ToolCallLogDto[] }>(res);
  return data.logs;
}

export async function confirmPendingAction(
  id: string,
): Promise<ConfirmationActionResult> {
  const res = await fetch(`/api/confirmations/${id}/confirm`, {
    method: "POST",
  });
  return parseJsonOrThrow<ConfirmationActionResult>(res);
}

export async function cancelPendingAction(
  id: string,
): Promise<ConfirmationActionResult> {
  const res = await fetch(`/api/confirmations/${id}/cancel`, {
    method: "POST",
  });
  return parseJsonOrThrow<ConfirmationActionResult>(res);
}
