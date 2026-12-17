"use client";

import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertCircle,
  BotOff,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmationCard } from "@/features/agent/components/ConfirmationCard";
import { ConversationSidebar } from "@/features/agent/components/ConversationSidebar";
import { ToolCallCard } from "@/features/agent/components/ToolCallCard";
import { TracePanel } from "@/features/agent/components/TracePanel";
import { VoiceControls } from "@/features/agent/components/VoiceControls";
import {
  agentKeys,
  useAgentSettingsQuery,
  useConversationDetailQuery,
  useConversationsQuery,
  useDeleteConversationMutation,
  useRenameConversationMutation,
  useUpdateAgentSettingsMutation,
} from "@/features/agent/hooks/use-agent";
import {
  useVoiceSession,
  type SpeakTextOptions,
} from "@/features/agent/hooks/use-voice-session";
import type {
  StoredMessageDto,
  VoiceLanguage,
} from "@/features/agent/types/agent";
import {
  buildCanonicalVoiceResponse,
  type CanonicalVoiceResponse,
} from "@/lib/multilingual/canonical-response";
import { type DetectedLanguage } from "@/lib/multilingual/recognition";

interface ChatPanelProps {
  agentEnabled: boolean;
  onEnableAgent?: () => void;
  onReturnToManual?: () => void;
}

const MUTATING_TOOLS = new Set(["createTask", "updateTask", "completeTask"]);

function storedToUiMessages(rows: StoredMessageDto[]): UIMessage[] {
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    parts: row.parts as UIMessage["parts"],
  }));
}

function extractToolInfo(part: unknown): {
  toolName: string;
  args?: Record<string, unknown>;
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
    return {
      toolName: record.toolName,
      args: record.args as Record<string, unknown> | undefined,
      result,
      status,
    };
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
    return {
      toolName,
      args: record.input as Record<string, unknown> | undefined,
      result: output,
      status,
    };
  }

  return null;
}

export function ChatPanel({
  agentEnabled,
  onEnableAgent,
  onReturnToManual,
}: ChatPanelProps) {
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const activeConvRef = useRef<string | null>(null);
  activeConvRef.current = activeConversationId;

  const [input, setInput] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [lastVerifiedReply, setLastVerifiedReply] = useState<string | null>(
    null,
  );
  const [lastCanonicalReply, setLastCanonicalReply] =
    useState<CanonicalVoiceResponse | null>(null);
  const lastQueryLanguageRef = useRef<DetectedLanguage | null>(null);
  const lastServerLanguageRef = useRef<DetectedLanguage | null>(null);

  const settingsQuery = useAgentSettingsQuery();
  const updateSettingsMutation = useUpdateAgentSettingsMutation();
  const voiceLanguage = settingsQuery.data?.voiceLanguage ?? "auto";
  const voiceAutoSend = settingsQuery.data?.voiceAutoSend ?? false;
  const voiceTtsEnabled = settingsQuery.data?.voiceTtsEnabled ?? false;
  const voiceStyle = settingsQuery.data?.voiceStyle ?? "indian-neutral";

  const conversationsQuery = useConversationsQuery();
  const detailQuery = useConversationDetailQuery(activeConversationId);
  const renameMutation = useRenameConversationMutation();
  const deleteMutation = useDeleteConversationMutation();

  const voiceTtsEnabledRef = useRef(voiceTtsEnabled);
  voiceTtsEnabledRef.current = voiceTtsEnabled;
  const voiceLanguageRef = useRef(voiceLanguage);
  voiceLanguageRef.current = voiceLanguage;
  const voiceStyleRef = useRef(voiceStyle);
  voiceStyleRef.current = voiceStyle;
  const speakTextRef = useRef<
    (text: string, options?: SpeakTextOptions) => Promise<void>
  >(async () => {});
  const stopAudioRef = useRef<() => void>(() => {});
  const sendMessageRef = useRef<(msg: { text: string }) => Promise<void>>(
    async () => {},
  );

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        fetch: async (url, init) => {
          let nextInit = init;
          if (init?.body && typeof init.body === "string") {
            try {
              const parsedBody = JSON.parse(init.body) as Record<
                string,
                unknown
              >;
              if (activeConvRef.current) {
                parsedBody.conversationId = activeConvRef.current;
              }
              nextInit = { ...init, body: JSON.stringify(parsedBody) };
            } catch {
              // Keep original body if not JSON
            }
          }

          const response = await fetch(url, nextInit);
          const convHeader = response.headers.get("x-conversation-id");
          if (convHeader && convHeader !== activeConvRef.current) {
            activeConvRef.current = convHeader;
            setActiveConversationId(convHeader);
          }
          const langHeader = response.headers.get("x-detected-language");
          if (
            langHeader === "en-IN" ||
            langHeader === "hi-IN" ||
            langHeader === "mr-IN" ||
            langHeader === "hinglish" ||
            langHeader === "minglish"
          ) {
            lastServerLanguageRef.current = langHeader;
          }
          return response;
        },
      }),
    [],
  );

  const { messages, setMessages, sendMessage, status, stop, error } = useChat({
    transport,
    onFinish: ({ message, isAbort, isDisconnect, isError }) => {
      if (isAbort || isDisconnect || isError) {
        return;
      }
      setLastFailedPrompt(null);
      void queryClient.invalidateQueries({ queryKey: agentKeys.conversations });
      if (activeConvRef.current) {
        void queryClient.invalidateQueries({
          queryKey: agentKeys.trace(activeConvRef.current),
        });
      }

      const parts = message.parts ?? [];
      const mutated = parts.some((part) => {
        const info = extractToolInfo(part);
        return (
          info && MUTATING_TOOLS.has(info.toolName) && info.status === "success"
        );
      });
      if (mutated) {
        void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      }

      // Security rule (T15): TTS receives ONLY the final verified assistant response text.
      const verifiedText = parts
        .filter(
          (part): part is { type: "text"; text: string } =>
            typeof part === "object" &&
            part !== null &&
            (part as Record<string, unknown>).type === "text" &&
            typeof (part as Record<string, unknown>).text === "string",
        )
        .map((part) => part.text.trim())
        .filter(Boolean)
        .join(" ");

      if (verifiedText) {
        const canonical = buildCanonicalVoiceResponse({
          responseId: message.id,
          conversationId: activeConvRef.current,
          writtenText: verifiedText,
          explicitLanguage: voiceLanguageRef.current,
          queryLanguage:
            lastServerLanguageRef.current ?? lastQueryLanguageRef.current,
          voiceStyle: voiceStyleRef.current,
          voiceAccent: "en-IN",
        });
        setLastVerifiedReply(canonical.writtenText);
        setLastCanonicalReply(canonical);
        if (voiceTtsEnabledRef.current) {
          void speakTextRef.current(canonical.spokenText, {
            languageOverride: canonical.resolvedLanguage,
            responseId: canonical.responseId,
            conversationId: canonical.conversationId,
          });
        }
      }
    },
  });

  sendMessageRef.current = sendMessage;

  const handleTranscriptReady = useCallback(
    (
      transcript: string,
      shouldAutoSend: boolean,
      detectedLanguage?: VoiceLanguage,
    ) => {
      if (detectedLanguage && detectedLanguage !== "auto") {
        lastQueryLanguageRef.current = detectedLanguage;
      }
      if (shouldAutoSend && agentEnabled) {
        stopAudioRef.current();
        lastServerLanguageRef.current = null;
        setLastFailedPrompt(transcript);
        setInput("");
        void sendMessageRef.current({ text: transcript });
        return;
      }
      setInput(transcript);
    },
    [agentEnabled],
  );

  const voice = useVoiceSession({
    agentEnabled,
    voiceLanguage,
    voiceStyle,
    voiceAutoSend,
    onTranscriptReady: handleTranscriptReady,
  });
  speakTextRef.current = voice.speakText;
  stopAudioRef.current = voice.stopAudio;

  useEffect(() => {
    if (activeConversationId === null) {
      setMessages([]);
      return;
    }
    if (detailQuery.data?.messages) {
      setMessages(storedToUiMessages(detailQuery.data.messages));
    }
  }, [activeConversationId, detailQuery.data, setMessages]);

  const isStreaming = status === "streaming" || status === "submitted";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !agentEnabled || isStreaming) {
      return;
    }
    voice.stopAudio();
    lastServerLanguageRef.current = null;
    setLastFailedPrompt(trimmed);
    setInput("");
    await sendMessage({ text: trimmed });
  }

  async function handleRetry() {
    if (!lastFailedPrompt || !agentEnabled || isStreaming) {
      return;
    }
    voice.stopAudio();
    lastServerLanguageRef.current = null;
    await sendMessage({ text: lastFailedPrompt });
  }

  return (
    <section
      aria-label="AI Agent Assistant"
      className="flex h-[calc(100dvh-16.5rem)] min-h-[380px] flex-col overflow-hidden rounded-[var(--nudge-radius-lg)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] shadow-[var(--nudge-shadow)] lg:h-[calc(100vh-8.5rem)] lg:min-h-[500px]"
    >
      <div className="flex items-center justify-between border-b border-[var(--nudge-border)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-[var(--nudge-radius-sm)] bg-[var(--nudge-primary-soft)] text-[var(--nudge-primary)]"
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[var(--nudge-text)]">
              Nudge Assistant
            </h2>
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--nudge-text-secondary)]">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  agentEnabled
                    ? "bg-[var(--nudge-success-text)]"
                    : "bg-[var(--nudge-text-muted)]"
                }`}
                aria-hidden="true"
              />
              <span>{agentEnabled ? "Online" : "Disabled"}</span>
            </p>
          </div>
        </div>
        {onReturnToManual && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onReturnToManual}
            className="lg:hidden"
          >
            Manual Tasks
          </Button>
        )}
      </div>

      <ConversationSidebar
        conversations={conversationsQuery.data ?? []}
        activeConversationId={activeConversationId}
        isLoading={conversationsQuery.isLoading}
        errorMessage={
          conversationsQuery.isError
            ? conversationsQuery.error?.message ||
              "Could not load conversations."
            : null
        }
        onRetry={() => void conversationsQuery.refetch()}
        onSelect={(id) => {
          voice.stopAudio();
          setLastVerifiedReply(null);
          setLastCanonicalReply(null);
          setActiveConversationId(id);
          if (id === null) {
            setMessages([]);
          }
        }}
        onRename={async (id, title) => {
          await renameMutation.mutateAsync({ id, title });
        }}
        onDelete={async (id) => {
          await deleteMutation.mutateAsync(id);
        }}
      />

      <VoiceControls
        agentEnabled={agentEnabled}
        voiceLanguage={voiceLanguage}
        voiceAutoSend={voiceAutoSend}
        voiceTtsEnabled={voiceTtsEnabled}
        voiceStyle={voiceStyle}
        voiceAccent={voice.voiceAccent}
        isPlaying={voice.isPlaying}
        isPaused={voice.isPaused}
        isMuted={voice.isMuted}
        volume={voice.volume}
        hasReplayableText={Boolean(lastVerifiedReply)}
        voiceStatusMessage={voice.voiceStatusMessage}
        onUpdateSettings={(patch) => updateSettingsMutation.mutate(patch)}
        onReplay={() => {
          if (lastCanonicalReply) {
            void voice.speakText(lastCanonicalReply.spokenText, {
              languageOverride:
                voiceLanguage === "auto"
                  ? lastCanonicalReply.resolvedLanguage
                  : voiceLanguage,
              responseId: lastCanonicalReply.responseId,
              conversationId: lastCanonicalReply.conversationId,
            });
          } else if (lastVerifiedReply) {
            void voice.speakText(lastVerifiedReply);
          }
        }}
        onPauseAudio={voice.pauseAudio}
        onResumeAudio={() => {
          void voice.resumeAudio();
        }}
        onStopAudio={voice.stopAudio}
        onVolumeChange={voice.setVolume}
        onAccentChange={voice.setVoiceAccent}
        onToggleMute={voice.toggleMute}
      />

      {!agentEnabled && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 border-b border-[var(--nudge-warning-text)]/25 bg-[var(--nudge-warning)]/60 px-4 py-2.5 text-xs text-[var(--nudge-warning-text)]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <BotOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            AI Agent is disabled. Classic task management remains active.
          </span>
          {onEnableAgent && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onEnableAgent}
            >
              Enable Agent
            </Button>
          )}
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {activeConversationId && detailQuery.isLoading && (
          <p role="status" className="text-xs text-[var(--nudge-text-muted)]">
            Loading conversation...
          </p>
        )}

        {activeConversationId && detailQuery.isError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/40 px-3 py-2 text-xs text-[var(--nudge-danger-text)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {detailQuery.error?.message ||
                "Could not load conversation messages."}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => void detailQuery.refetch()}
            >
              <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {messages.length === 0 && !detailQuery.isLoading && (
          <div className="rounded-[var(--nudge-radius-md)] border border-dashed border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] p-4 text-xs text-[var(--nudge-text-secondary)]">
            <p className="font-medium text-[var(--nudge-text)]">
              Ask Nudge to manage your tasks
            </p>
            <p className="mt-1">
              Try &ldquo;Add task buy milk tomorrow 5pm&rdquo;, &ldquo;Show my
              pending tasks&rdquo;, or &ldquo;Kal 5 baje gym add kar&rdquo;.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2 ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role !== "user" ? (
              <span
                className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nudge-lavender)] text-[var(--nudge-lavender-text)]"
                aria-hidden="true"
              >
                <Sparkles className="h-3 w-3" />
              </span>
            ) : null}
            <div
              className={`max-w-[85%] rounded-[var(--nudge-radius-md)] px-3.5 py-2.5 text-sm ${
                msg.role === "user"
                  ? "bg-[var(--nudge-primary-soft)] text-[var(--nudge-text)]"
                  : "border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] text-[var(--nudge-text)]"
              }`}
            >
              {(msg.parts ?? []).map((part, idx) => {
                if (
                  typeof part === "object" &&
                  part !== null &&
                  (part as Record<string, unknown>).type === "text"
                ) {
                  const text = (part as { text?: string }).text ?? "";
                  return (
                    <p key={idx} className="whitespace-pre-wrap">
                      {text}
                    </p>
                  );
                }

                const toolInfo = extractToolInfo(part);
                if (toolInfo) {
                  const data = toolInfo.result?.data as
                    Record<string, unknown> | undefined;
                  const needsConfirm =
                    toolInfo.toolName === "deleteTask" &&
                    toolInfo.status === "success" &&
                    data?.status === "confirmation_required" &&
                    typeof data.confirmationId === "string";

                  return (
                    <div key={idx}>
                      <ToolCallCard
                        toolName={toolInfo.toolName}
                        args={toolInfo.args}
                        result={toolInfo.result}
                        status={toolInfo.status}
                      />
                      {needsConfirm && (
                        <ConfirmationCard
                          confirmationId={data.confirmationId as string}
                          title={
                            typeof data.title === "string" ? data.title : "Task"
                          }
                          summary={
                            typeof data.summary === "string"
                              ? data.summary
                              : "Confirm deleting this task."
                          }
                          agentEnabled={agentEnabled}
                          persistedStatus={
                            detailQuery.data?.confirmations?.find(
                              (c) => c.id === data.confirmationId,
                            )?.status
                          }
                          onResolved={() => {
                            if (activeConvRef.current) {
                              void queryClient.invalidateQueries({
                                queryKey: agentKeys.conversation(
                                  activeConvRef.current,
                                ),
                              });
                            }
                          }}
                        />
                      )}
                    </div>
                  );
                }

                return null;
              })}
            </div>
          </div>
        ))}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/40 px-3 py-2 text-xs text-[var(--nudge-danger-text)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error.message || "Something went wrong with the AI agent."}
            </span>
            {lastFailedPrompt && agentEnabled && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleRetry}
              >
                <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                Retry
              </Button>
            )}
          </div>
        )}
      </div>

      <TracePanel conversationId={activeConversationId} />

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3 py-3"
      >
        <Button
          type="button"
          size="sm"
          variant={voice.isListening ? "danger" : "secondary"}
          disabled={
            !agentEnabled ||
            isStreaming ||
            voice.isTranscribing ||
            !voice.canUseVoiceInput
          }
          onClick={() => {
            if (voice.isListening) {
              voice.stopListening();
            } else {
              void voice.startListening();
            }
          }}
          aria-label={
            !voice.canUseVoiceInput
              ? "Voice input unavailable in this browser"
              : voice.isListening
                ? "Stop voice input"
                : "Start voice input"
          }
          title={
            !voice.canUseVoiceInput
              ? "Voice input is unavailable in this browser. Type your message instead."
              : voice.isListening
                ? "Stop recording"
                : "Speak in English, Hindi, Hinglish, or Marathi"
          }
        >
          {voice.canUseVoiceInput ? (
            <Mic className="h-4 w-4" aria-hidden="true" />
          ) : (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            agentEnabled
              ? voice.isTranscribing
                ? "Transcribing voice..."
                : "Ask Nudge to add, update, or list tasks..."
              : "Agent is disabled"
          }
          aria-label="Agent message input"
          disabled={!agentEnabled || isStreaming}
        />
        {isStreaming ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => stop()}
            aria-label="Stop response"
          >
            <Square className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={!agentEnabled || !input.trim()}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </form>
    </section>
  );
}
