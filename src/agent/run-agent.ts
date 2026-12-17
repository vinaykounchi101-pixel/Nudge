import {
  stepCountIs,
  streamText,
  type LanguageModel,
  type ModelMessage,
} from "ai";
import type { AgentContext, ToolTraceEntry } from "@/agent/core/context";
import { buildSystemPrompt } from "@/agent/prompts";
import { recognizeMultilingualInput } from "@/agent/multilingual/recognition";
import {
  modelProviderFactory,
  type ModelProviderFactory,
} from "@/agent/providers";
import {
  APPROVED_TOOL_NAMES,
  buildTaskTools,
  type BuildTaskToolsDeps,
} from "@/agent/tools";
import type { MessageRow } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import { AppError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import {
  agentSettingsService,
  type AgentSettingsService,
} from "@/server/services/agent-settings.service";
import {
  conversationService,
  type ConversationService,
} from "@/server/services/conversation.service";
import {
  toolCallLogService,
  type ToolCallLogService,
} from "@/server/services/tool-call-log.service";

export interface RunAgentInput {
  userId: string;
  message: string;
  conversationId?: string;
  requestId?: string;
}

export interface RunAgentDeps {
  providerFactory?: ModelProviderFactory;
  modelOverride?: LanguageModel;
  agentSettings?: AgentSettingsService;
  conversations?: ConversationService;
  toolCallLogs?: ToolCallLogService;
  toolsDeps?: BuildTaskToolsDeps;
  now?: () => Date;
}

export interface RunAgentOutput {
  conversationId: string;
  provider: string;
  modelId: string;
  resolvedLanguage: string;
  toUIMessageStreamResponse: () => Response;
  waitForCompletion: () => Promise<{
    text: string;
    stepCount: number;
    traces: ToolTraceEntry[];
  }>;
}

function extractTextFromStoredParts(parts: unknown[]): string {
  return parts
    .filter(
      (part): part is { type: "text"; text: string } =>
        typeof part === "object" &&
        part !== null &&
        (part as Record<string, unknown>).type === "text" &&
        typeof (part as Record<string, unknown>).text === "string",
    )
    .map((part) => part.text)
    .join("\n")
    .trim();
}

export function toModelMessages(rows: MessageRow[]): ModelMessage[] {
  const result: ModelMessage[] = [];
  for (const row of rows) {
    const text = extractTextFromStoredParts(row.parts);
    if (!text) {
      continue;
    }
    if (row.role === "user") {
      result.push({ role: "user", content: text });
    } else {
      result.push({ role: "assistant", content: text });
    }
  }
  return result;
}

export async function runAgent(
  input: RunAgentInput,
  deps: RunAgentDeps = {},
): Promise<RunAgentOutput> {
  const env = getServerEnv();
  const now = (deps.now ?? (() => new Date()))();
  const settings = deps.agentSettings ?? agentSettingsService;
  const conversations = deps.conversations ?? conversationService;
  const toolCallLogs = deps.toolCallLogs ?? toolCallLogService;
  const providerFactory = deps.providerFactory ?? modelProviderFactory;

  const trimmedMessage = input.message.trim();
  if (!trimmedMessage) {
    throw new ValidationError("Message cannot be empty.");
  }

  // 1. Server-side enforcement: reject when agent is disabled.
  await settings.assertEnabled(input.userId);
  const statusSnapshot =
    typeof settings.getStatus === "function"
      ? await settings.getStatus(input.userId)
      : null;
  const recognition = recognizeMultilingualInput(trimmedMessage);

  // 2. Verify or create isolated conversation, then load bounded history.
  const conversation = await conversations.getOrCreateForChat(
    input.userId,
    input.conversationId,
    trimmedMessage,
  );
  const { messages: historyRows } = await conversations.getWithMessages(
    input.userId,
    conversation.id,
    env.MAX_HISTORY_MESSAGES,
  );

  // 3. Persist the user message before running the model.
  await conversations.appendMessage(input.userId, conversation.id, "user", [
    { type: "text", text: trimmedMessage },
  ]);

  const modelMessages: ModelMessage[] = [
    ...toModelMessages(historyRows),
    { role: "user", content: trimmedMessage },
  ];

  // 4. Resolve model via provider-neutral factory (or injected test model).
  const resolved = deps.modelOverride
    ? {
        provider: "mock",
        modelId: "mock-model",
        model: deps.modelOverride,
        timeoutMs: env.AI_REQUEST_TIMEOUT_MS,
        maxRetries: 0,
      }
    : providerFactory.resolve();

  const traces: ToolTraceEntry[] = [];
  const ctx: AgentContext = {
    userId: input.userId,
    conversationId: conversation.id,
    now,
    timezone: env.APP_TIMEZONE,
    preferredVoiceLanguage: statusSnapshot?.voiceLanguage ?? "auto",
    recognition,
    onToolTrace: (entry) => {
      traces.push(entry);
    },
  };

  const tools = buildTaskTools(ctx, deps.toolsDeps);
  const system = buildSystemPrompt(ctx);
  const startedAt = Date.now();

  let resolveCompletion!: (value: {
    text: string;
    stepCount: number;
    traces: ToolTraceEntry[];
  }) => void;
  const completionPromise = new Promise<{
    text: string;
    stepCount: number;
    traces: ToolTraceEntry[];
  }>((resolve) => {
    resolveCompletion = resolve;
  });

  const streamResult = streamText({
    model: resolved.model,
    system,
    messages: modelMessages,
    tools,
    activeTools: [...APPROVED_TOOL_NAMES],
    stopWhen: stepCountIs(env.MAX_AGENT_STEPS),
    maxOutputTokens: env.MAX_OUTPUT_TOKENS,
    maxRetries: resolved.maxRetries,
    abortSignal: AbortSignal.timeout(resolved.timeoutMs),
    onFinish: async ({ text, steps, totalUsage }) => {
      const stepCount = steps.length;
      const hitStepLimit =
        stepCount >= env.MAX_AGENT_STEPS && (!text || text.trim().length === 0);

      const finalText = hitStepLimit
        ? `I stopped after ${env.MAX_AGENT_STEPS} steps. Please review the completed actions above or continue with a more specific request.`
        : text;

      const assistantParts: unknown[] = [];
      for (const trace of traces) {
        assistantParts.push({
          type: "tool-invocation",
          toolName: trace.toolName,
          args: trace.arguments,
          result: trace.result,
          status: trace.status,
          durationMs: trace.durationMs,
        });
      }
      if (finalText) {
        assistantParts.push({ type: "text", text: finalText });
      }

      try {
        const savedMessage = await conversations.appendMessage(
          input.userId,
          conversation.id,
          "assistant",
          assistantParts.length > 0
            ? assistantParts
            : [{ type: "text", text: "" }],
        );

        if (traces.length > 0) {
          await toolCallLogs.recordBatch(
            traces.map((trace, index) => ({
              userId: input.userId,
              conversationId: conversation.id,
              messageId: savedMessage.id,
              stepIndex: index,
              toolName: trace.toolName,
              arguments: trace.arguments,
              result: trace.result,
              status: trace.status,
              durationMs: trace.durationMs,
            })),
          );
        }
      } catch (persistErr) {
        logger.error("Failed to persist agent output", {
          requestId: input.requestId,
          conversationId: conversation.id,
          errorName:
            persistErr instanceof Error ? persistErr.name : "UnknownError",
        });
      }

      logger.info("Agent run completed", {
        requestId: input.requestId,
        conversationId: conversation.id,
        provider: resolved.provider,
        modelId: resolved.modelId,
        stepCount,
        toolCallCount: traces.length,
        durationMs: Date.now() - startedAt,
        totalTokens: totalUsage?.totalTokens,
      });

      resolveCompletion({
        text: finalText,
        stepCount,
        traces,
      });
    },
    onError: ({ error }) => {
      const mapped = providerFactory.classifyError(resolved.provider, error);
      logger.error("Agent stream error", {
        requestId: input.requestId,
        conversationId: conversation.id,
        provider: resolved.provider,
        code: mapped.code,
      });
      resolveCompletion({
        text: mapped.message,
        stepCount: 0,
        traces,
      });
    },
  });

  const resolvedLanguage =
    ctx.preferredVoiceLanguage && ctx.preferredVoiceLanguage !== "auto"
      ? ctx.preferredVoiceLanguage
      : recognition.primaryLanguage;

  return {
    conversationId: conversation.id,
    provider: resolved.provider,
    modelId: resolved.modelId,
    resolvedLanguage,
    toUIMessageStreamResponse: () =>
      streamResult.toUIMessageStreamResponse({
        headers: {
          "x-conversation-id": conversation.id,
          "x-detected-language": resolvedLanguage,
          ...(input.requestId ? { "x-request-id": input.requestId } : {}),
        },
        onError: (err) => {
          const mapped =
            err instanceof AppError
              ? err
              : providerFactory.classifyError(resolved.provider, err);
          return mapped.message;
        },
      }),
    waitForCompletion: () => completionPromise,
  };
}
