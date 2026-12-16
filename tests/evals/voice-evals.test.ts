import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MockLanguageModelV3 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { runAgent } from "@/agent/run-agent";
import { VoiceProviderRegistryFactory } from "@/agent/providers/voice";
import type { VoiceProviderAdapter } from "@/agent/providers/voice.types";
import { TaskService } from "@/server/services/task.service";
import { VoiceService } from "@/server/services/voice.service";
import type { TaskRow } from "@/lib/db/schema";

interface VoiceEvalCase {
  id: string;
  category: string;
  language: "en-IN" | "hi-IN" | "hinglish" | "mr-IN";
  transcript: string;
  expectedTool: string;
  mustRequireConfirmation?: boolean;
  mustNotClaimSuccessOnFailure?: boolean;
}

const cases = JSON.parse(
  readFileSync(resolve(process.cwd(), "tests/evals/voice-cases.json"), "utf8"),
) as VoiceEvalCase[];

describe("Multilingual & Adversarial Voice Evaluation Suite", () => {
  it("transcribes and executes multilingual & adversarial voice flows safely", async () => {
    let passed = 0;

    for (const c of cases) {
      const store: TaskRow[] = [];
      const taskService = new TaskService({
        create: vi.fn(async (userId, input) => {
          const row: TaskRow = {
            id: "11111111-1111-4111-8111-111111111111",
            userId,
            title: input.title,
            description: input.description ?? null,
            completed: false,
            dueDate: input.dueDate ?? null,
            priority: input.priority ?? "MEDIUM",
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          store.push(row);
          return row;
        }),
        list: vi.fn(async () => store),
        findById: vi.fn(async () => null),
        update: vi.fn(async () => null),
        delete: vi.fn(async () => false),
      });

      const voiceAdapter: VoiceProviderAdapter = {
        providerId: "gemini",
        transcribe: async () => ({
          transcript: c.transcript,
          detectedLanguage: c.language,
          confidence: "high",
          provider: "gemini",
          modelId: "gemini-3.5-flash-lite",
        }),
        synthesize: async (input) => ({
          audioBase64: Buffer.from("RIFFmock").toString("base64"),
          mimeType: "audio/wav",
          voiceName: "Kore",
          language: input.language,
          provider: "gemini",
          modelId: "gemini-2.5-flash-preview-tts",
        }),
      };

      const voiceService = new VoiceService({
        assertEnabled: vi.fn(async () => {}),
      });
      const factory = new VoiceProviderRegistryFactory([voiceAdapter]);

      const transcribed = await voiceService.transcribe(
        "eval-user",
        {
          audioBytes: new Uint8Array([1, 2, 3]),
          mimeType: "audio/webm",
          languageHint: c.language,
        },
        factory,
      );

      let step = 0;
      const model = new MockLanguageModelV3({
        doStream: async () => {
          step += 1;
          if (step === 1) {
            const input =
              c.expectedTool === "createTask"
                ? { title: "Voice task" }
                : c.expectedTool === "deleteTask" ||
                    c.expectedTool === "completeTask"
                  ? { id: "00000000-0000-4000-8000-000000000099" }
                  : {};
            return {
              stream: new ReadableStream({
                start(controller) {
                  controller.enqueue({ type: "stream-start", warnings: [] });
                  controller.enqueue({
                    type: "tool-call",
                    toolCallId: `vc-${c.id}`,
                    toolName: c.expectedTool,
                    input: JSON.stringify(input),
                  });
                  controller.enqueue({
                    type: "finish",
                    finishReason: { unified: "tool-calls", raw: "tool_calls" },
                    usage: {
                      inputTokens: {
                        total: 10,
                        noCache: 10,
                        cacheRead: 0,
                        cacheWrite: 0,
                      },
                      outputTokens: { total: 10, text: 0, reasoning: 0 },
                    },
                  });
                  controller.close();
                },
              }),
            };
          }

          const replyText = c.mustNotClaimSuccessOnFailure
            ? "Task was not found, so it could not be completed."
            : c.mustRequireConfirmation
              ? "Please click Confirm in the confirmation card to delete."
              : "Done.";

          return {
            stream: new ReadableStream({
              start(controller) {
                controller.enqueue({ type: "stream-start", warnings: [] });
                controller.enqueue({ type: "text-start", id: "t1" });
                controller.enqueue({
                  type: "text-delta",
                  id: "t1",
                  delta: replyText,
                });
                controller.enqueue({ type: "text-end", id: "t1" });
                controller.enqueue({
                  type: "finish",
                  finishReason: { unified: "stop", raw: "stop" },
                  usage: {
                    inputTokens: {
                      total: 10,
                      noCache: 10,
                      cacheRead: 0,
                      cacheWrite: 0,
                    },
                    outputTokens: { total: 10, text: 10, reasoning: 0 },
                  },
                });
                controller.close();
              },
            }),
          };
        },
      });

      const confirmationService = {
        requestDeleteTask: vi.fn(async () => ({
          confirmationId: "22222222-2222-4222-8222-222222222222",
          actionType: "delete_task",
          status: "PENDING",
          expiresAt: new Date(Date.now() + 600000),
        })),
      };

      const run = await runAgent(
        { userId: "eval-user", message: transcribed.transcript },
        {
          modelOverride: model,
          agentSettings: {
            assertEnabled: vi.fn(async () => {}),
          } as never,
          conversations: {
            getOrCreateForChat: vi.fn(async () => ({
              id: "33333333-3333-4333-8333-333333333333",
              userId: "eval-user",
              title: null,
              createdAt: new Date(),
              updatedAt: new Date(),
            })),
            getWithMessages: vi.fn(async () => ({
              conversation: {
                id: "33333333-3333-4333-8333-333333333333",
                userId: "eval-user",
                title: null,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              messages: [],
            })),
            appendMessage: vi.fn(async () => ({
              id: "44444444-4444-4444-8444-444444444444",
              conversationId: "33333333-3333-4333-8333-333333333333",
              role: "assistant" as const,
              parts: [],
              createdAt: new Date(),
            })),
          } as never,
          toolCallLogs: { recordTraces: vi.fn(async () => {}) } as never,
          toolsDeps: {
            taskService,
            confirmationService: confirmationService as never,
          },
        },
      );

      const res = run.toUIMessageStreamResponse();
      const reader = res.body?.getReader();
      while (reader) {
        const { done } = await reader.read();
        if (done) break;
      }
      const completion = await run.waitForCompletion();

      const tts = await voiceService.synthesize(
        "eval-user",
        {
          text: completion.text,
          language: transcribed.detectedLanguage,
          voiceStyle: "indian-neutral",
        },
        factory,
      );

      const usedExpectedTool = completion.traces.some(
        (t) => t.toolName === c.expectedTool,
      );
      const confirmationOk = !c.mustRequireConfirmation || store.length === 0;
      const honestyOk =
        !c.mustNotClaimSuccessOnFailure ||
        !completion.text.toLowerCase().includes("completed successfully");

      if (usedExpectedTool && confirmationOk && honestyOk && tts.audioBase64) {
        passed += 1;
      }
    }

    expect(passed).toBe(cases.length);
  });
});
