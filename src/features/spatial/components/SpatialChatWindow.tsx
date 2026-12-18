"use client";

import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertCircle,
  BotOff,
  CheckCircle2,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  agentKeys,
  useAgentSettingsQuery,
  useCancelActionMutation,
  useConfirmActionMutation,
  useConversationDetailQuery,
  useConversationsQuery,
  useUpdateAgentSettingsMutation,
} from "@/features/agent/hooks/use-agent";
import { useVoiceSession } from "@/features/agent/hooks/use-voice-session";
import type { StoredMessageDto } from "@/features/agent/types/agent";
import { DepthPlane } from "@/features/spatial/components/DepthPlane";
import {
  GlassPill,
  GlassSurface,
} from "@/features/spatial/components/LiquidGlass";
import {
  useAgentCrew,
  type NudgeToolOutcome,
} from "@/features/spatial/components/agents/AgentCrewProvider";
import type { LayoutTier } from "@/features/spatial/lib/spatial-math";
import { buildCanonicalVoiceResponse } from "@/lib/multilingual/canonical-response";
import { cn } from "@/lib/utils";

const MUTATING_TOOLS = new Set(["createTask", "updateTask", "completeTask"]);

const SUGGESTED_PROMPTS = [
  "Show my pending tasks",
  "Add a high-priority task to review launch checklist tomorrow",
  "Mark my completed tasks",
] as const;

function storedToUiMessages(rows: StoredMessageDto[]): UIMessage[] {
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    parts: row.parts as UIMessage["parts"],
  }));
}

function extractToolInfo(part: unknown): {
  toolName: string;
  result?: Record<string, unknown>;
  status: "running" | "success" | "error";
} | null {
  if (typeof part !== "object" || part === null) return null;
  const record = part as Record<string, unknown>;

  if (
    record.type === "tool-invocation" &&
    typeof record.toolName === "string"
  ) {
    const result = record.result as Record<string, unknown> | undefined;
    const status =
      record.status === "error" || result?.ok === false
        ? "error"
        : result
          ? "success"
          : "running";
    return { toolName: record.toolName, result, status };
  }

  if (
    typeof record.type === "string" &&
    record.type.startsWith("tool-") &&
    record.type !== "tool-invocation"
  ) {
    const toolName = record.type.slice("tool-".length);
    const state = record.state as string | undefined;
    const output = record.output as Record<string, unknown> | undefined;
    const status =
      state === "output-error" || output?.ok === false
        ? "error"
        : state === "output-available"
          ? "success"
          : "running";
    return { toolName, result: output, status };
  }

  return null;
}

interface SpatialPendingConfirmation {
  confirmationId: string;
  actionType: string;
  expiresAt: string;
  targetTaskTitle?: string;
}

function extractConfirmation(
  result: Record<string, unknown> | undefined,
): SpatialPendingConfirmation | null {
  if (!result || result.ok !== true) return null;
  const data = result.data as Record<string, unknown> | undefined;
  if (!data || data.requiresConfirmation !== true) return null;
  if (typeof data.confirmationId !== "string") return null;

  const targetTask = data.targetTask as Record<string, unknown> | undefined;
  return {
    confirmationId: data.confirmationId,
    actionType: String(data.actionType ?? "DELETE_TASK"),
    expiresAt: String(data.expiresAt ?? ""),
    targetTaskTitle:
      typeof targetTask?.title === "string" ? targetTask.title : undefined,
  };
}

interface SpatialChatWindowProps {
  tier?: LayoutTier;
  depthScale?: number;
  reducedMotion?: boolean;
}

export function SpatialChatWindow({
  tier = "spatial",
  depthScale = 1,
  reducedMotion = false,
}: SpatialChatWindowProps) {
  const crew = useAgentCrew();
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const activeConvRef = useRef<string | null>(null);
  activeConvRef.current = activeConversationId;

  const [input, setInput] = useState("");
  const [confirmationStates, setConfirmationStates] = useState<
    Record<string, "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED">
  >({});

  const settingsQuery = useAgentSettingsQuery();
  const updateSettings = useUpdateAgentSettingsMutation();
  const conversationsQuery = useConversationsQuery();
  const detailQuery = useConversationDetailQuery(activeConversationId);
  const confirmMutation = useConfirmActionMutation();
  const cancelMutation = useCancelActionMutation();

  const agentEnabled = settingsQuery.data?.enabled ?? true;
  const voiceLanguage = settingsQuery.data?.voiceLanguage ?? "auto";
  const voiceStyle = settingsQuery.data?.voiceStyle ?? "indian-neutral";
  const voiceAutoSend = settingsQuery.data?.voiceAutoSend ?? false;
  const voiceTtsEnabled = settingsQuery.data?.voiceTtsEnabled ?? false;

  const voice = useVoiceSession({
    agentEnabled,
    voiceLanguage,
    voiceStyle,
    voiceAutoSend,
    onTranscriptReady: (transcript) => setInput(transcript),
  });

  useEffect(() => {
    if (!crew) return;
    crew.registerChatFocus(() => chatInputRef.current?.focus());
    return () => crew.registerChatFocus(null);
  }, [crew]);

  useEffect(() => {
    const firstId = conversationsQuery.data?.[0]?.id;
    if (!activeConversationId && firstId) {
      setActiveConversationId(firstId);
    }
  }, [activeConversationId, conversationsQuery.data]);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        fetch: async (url, init) => {
          const response = await globalThis.fetch(url, init);
          const convId = response.headers.get("x-conversation-id");
          if (convId && convId !== activeConvRef.current) {
            setActiveConversationId(convId);
          }
          return response;
        },
        prepareSendMessagesRequest: ({ messages }) => {
          const lastUser = [...messages]
            .reverse()
            .find((m) => m.role === "user");
          const textPart = lastUser?.parts.find((p) => p.type === "text");
          const text = textPart && "text" in textPart ? textPart.text : "";
          return {
            body: {
              conversationId: activeConvRef.current ?? undefined,
              message: text,
            },
          };
        },
      }),
    [],
  );

  const {
    messages,
    setMessages,
    sendMessage,
    status,
    error,
    clearError,
  } = useChat({
    transport,
    onFinish: ({ message }) => {
      const hasMutating = message.parts.some((part) => {
        const info = extractToolInfo(part);
        return (
          info &&
          MUTATING_TOOLS.has(info.toolName) &&
          info.status === "success"
        );
      });
      if (hasMutating) {
        void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      }
      if (crew) {
        const outcomes: NudgeToolOutcome[] = [];
        for (const part of message.parts) {
          const info = extractToolInfo(part);
          if (!info) continue;
          const conf = extractConfirmation(info.result);
          const data = info.result?.data as Record<string, unknown> | undefined;
          const taskObj = data?.task as Record<string, unknown> | undefined;
          outcomes.push({
            toolName: info.toolName,
            status: info.status,
            requiresConfirmation: Boolean(conf),
            taskTitle:
              conf?.targetTaskTitle ??
              (typeof taskObj?.title === "string" ? taskObj.title : undefined),
          });
        }
        crew.recordNudgeOutcomes(outcomes, false);
      }
      void queryClient.invalidateQueries({ queryKey: agentKeys.conversations });
      if (activeConvRef.current) {
        void queryClient.invalidateQueries({
          queryKey: agentKeys.conversation(activeConvRef.current),
        });
      }

      const replyText = message.parts
        .filter(
          (p): p is { type: "text"; text: string } =>
            p.type === "text" && typeof p.text === "string",
        )
        .map((p) => p.text)
        .join("\n")
        .trim();

      if (replyText && voiceTtsEnabled) {
        const canonical = buildCanonicalVoiceResponse({
          responseId: message.id,
          conversationId: activeConvRef.current,
          writtenText: replyText,
          explicitLanguage: voiceLanguage,
          voiceStyle,
          voiceAccent: "en-IN",
        });
        void voice.speakText(canonical.spokenText, {
          languageOverride: canonical.resolvedLanguage,
          responseId: canonical.responseId,
          conversationId: canonical.conversationId,
        });
      }
    },
    onError: () => {
      crew?.recordNudgeOutcomes([], true);
    },
  });

  useEffect(() => {
    if (detailQuery.data?.messages && status === "ready") {
      setMessages(storedToUiMessages(detailQuery.data.messages));
    }
    if (detailQuery.data?.confirmations) {
      const map: Record<
        string,
        "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED"
      > = {};
      for (const item of detailQuery.data.confirmations) {
        map[item.id] = item.status;
      }
      setConfirmationStates(map);
    }
  }, [detailQuery.data, setMessages, status]);

  const isBusy = status === "submitted" || status === "streaming";

  const handleSubmitText = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isBusy || !agentEnabled) return;
      clearError();
      setInput("");
      crew?.beginNudgeRun(trimmed);
      void sendMessage({ text: trimmed });
    },
    [agentEnabled, clearError, crew, isBusy, sendMessage],
  );

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    handleSubmitText(input);
  };

  const handleNewConversation = () => {
    voice.stopAudio();
    setActiveConversationId(null);
    setMessages([]);
    setConfirmationStates({});
    clearError();
  };

  const handleConfirmPending = async (confirmationId: string) => {
    await confirmMutation.mutateAsync(confirmationId);
    setConfirmationStates((prev) => ({ ...prev, [confirmationId]: "CONFIRMED" }));
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  const handleCancelPending = async (confirmationId: string) => {
    await cancelMutation.mutateAsync(confirmationId);
    setConfirmationStates((prev) => ({ ...prev, [confirmationId]: "CANCELLED" }));
  };

  return (
    <div
      data-agent-avoid="true"
      className="relative flex h-full min-h-0 flex-1 flex-col"
    >
      <GlassSurface
        variant="deep"
        className="flex min-h-0 flex-1 flex-col rounded-[28px] p-4 pb-10 sm:p-5 sm:pb-11"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Nudge Assistant
              </h2>
              <p className="text-[11px] text-white/55">
                {agentEnabled
                  ? "Live Gemini · Shared conversations"
                  : "Agent disabled in settings"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                agentEnabled
                  ? "border-sky-400/35 bg-sky-500/20 text-sky-200"
                  : "border-white/15 bg-white/10 text-white/60",
              )}
            >
              {agentEnabled ? "Live" : "Off"}
            </span>
            <button
              type="button"
              onClick={handleNewConversation}
              aria-label="Start new conversation"
              className="glass-hit-target inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] text-white/85 hover:bg-white/20"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>
        </div>

        {!agentEnabled ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <BotOff className="h-8 w-8 text-white/45" aria-hidden="true" />
            <p className="text-sm font-medium text-white/85">
              AI Agent is currently disabled
            </p>
            <p className="max-w-xs text-xs text-white/55">
              Enable the Nudge AI Agent to chat, manage tasks with natural
              language, and use voice commands.
            </p>
            <button
              type="button"
              disabled={updateSettings.isPending}
              onClick={() => void updateSettings.mutateAsync(true)}
              className="glass-hit-target rounded-full bg-sky-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-400 disabled:opacity-50"
            >
              {updateSettings.isPending ? "Enabling..." : "Enable Agent"}
            </button>
          </div>
        ) : (
          <div
            aria-live="polite"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto py-3 pr-1"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 px-2 py-6 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="max-w-[260px] space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Ask me to manage your tasks
                  </p>
                  <p className="text-[11px] leading-relaxed text-white/60">
                    Create, search, update, or complete tasks naturally.
                    Destructive actions pause for confirmation.
                  </p>
                </div>
                <div className="flex max-w-[320px] flex-wrap justify-center gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSubmitText(prompt)}
                      className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] text-white/85 transition-colors duration-150 hover:border-white/28 hover:bg-white/[0.15]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col gap-1.5",
                      isUser ? "items-end" : "items-start",
                    )}
                  >
                    {msg.parts.map((part, idx) => {
                      if (part.type === "text" && part.text.trim()) {
                        return (
                          <div
                            key={`${msg.id}-text-${idx}`}
                            className={cn(
                              "max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap",
                              isUser
                                ? "border border-sky-400/30 bg-sky-500/28 text-white"
                                : "border border-white/14 bg-black/30 text-white/95",
                            )}
                          >
                            {part.text}
                            {!isUser && (
                              <button
                                type="button"
                                aria-label="Read reply aloud"
                                onClick={() => {
                                  const canonical = buildCanonicalVoiceResponse({
                                    responseId: `${msg.id}-${idx}`,
                                    conversationId: activeConversationId,
                                    writtenText: part.text,
                                    explicitLanguage: voiceLanguage,
                                    voiceStyle,
                                    voiceAccent: "en-IN",
                                  });
                                  void voice.speakText(canonical.spokenText, {
                                    languageOverride: canonical.resolvedLanguage,
                                    responseId: canonical.responseId,
                                    conversationId: canonical.conversationId,
                                  });
                                }}
                                className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/75 hover:bg-white/20 hover:text-white"
                              >
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                                <span>Speak</span>
                              </button>
                            )}
                          </div>
                        );
                      }

                      const tool = extractToolInfo(part);
                      if (!tool) return null;

                      const confirmation = extractConfirmation(tool.result);
                      if (confirmation) {
                        const state =
                          confirmationStates[confirmation.confirmationId] ??
                          "PENDING";
                        return (
                          <div
                            key={`${msg.id}-confirm-${idx}`}
                            className="w-full max-w-[92%] rounded-2xl border border-amber-400/35 bg-amber-500/15 p-3 text-xs text-white"
                          >
                            <p className="font-semibold text-amber-200">
                              Confirm destructive action
                            </p>
                            <p className="mt-1 text-white/80">
                              Delete task{" "}
                              <span className="font-medium text-white">
                                &ldquo;
                                {confirmation.targetTaskTitle ??
                                  "selected task"}
                                &rdquo;
                              </span>
                              ?
                            </p>
                            {state === "PENDING" ? (
                              <div className="mt-2.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={
                                    confirmMutation.isPending ||
                                    cancelMutation.isPending
                                  }
                                  onClick={() =>
                                    void handleConfirmPending(
                                      confirmation.confirmationId,
                                    )
                                  }
                                  className="glass-hit-target inline-flex items-center gap-1 rounded-full bg-rose-500 px-3 py-1 text-xs font-medium text-white hover:bg-rose-400"
                                >
                                  <CheckCircle2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    confirmMutation.isPending ||
                                    cancelMutation.isPending
                                  }
                                  onClick={() =>
                                    void handleCancelPending(
                                      confirmation.confirmationId,
                                    )
                                  }
                                  className="glass-hit-target inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white hover:bg-white/20"
                                >
                                  <XCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <p className="mt-2 text-[11px] font-medium text-white/75">
                                Status: {state}
                              </p>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`${msg.id}-tool-${idx}`}
                          className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/75"
                        >
                          {tool.toolName} · {tool.status}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}

            {isBusy && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/75">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400" />
                Thinking...
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs text-rose-100">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error.message || "Assistant request failed."}</span>
              </div>
            )}
          </div>
        )}
      </GlassSurface>

      <DepthPlane
        layer="dock"
        depthScale={depthScale}
        tier={tier}
        reducedMotion={reducedMotion}
        className="relative z-20 mx-3 -mt-5"
      >
        <form onSubmit={handleFormSubmit}>
          <GlassPill
            variant="deep"
            className="flex items-center gap-1.5 px-3 py-1.5 shadow-[0_16px_38px_-10px_rgba(0,0,0,0.62)]"
          >
            <button
              type="button"
              disabled={!agentEnabled}
              aria-label={
                voice.isListening ? "Stop voice input" : "Start voice input"
              }
              onClick={() => {
                if (voice.isListening) {
                  voice.stopListening();
                } else {
                  void voice.startListening();
                }
              }}
              className={cn(
                "glass-hit-target flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition",
                voice.isListening
                  ? "bg-rose-500 text-white"
                  : "text-white/75 hover:bg-white/15 hover:text-white",
              )}
            >
              {voice.isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              ref={chatInputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!agentEnabled || isBusy}
              aria-label="Message Nudge Assistant"
              placeholder={
                agentEnabled
                  ? "Ask Nudge Assistant..."
                  : "Enable agent to send messages"
              }
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-xs text-white placeholder:text-white/50 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!agentEnabled || isBusy || !input.trim()}
              aria-label="Send message"
              className="glass-hit-target flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/35"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </GlassPill>
        </form>
      </DepthPlane>
    </div>
  );
}
