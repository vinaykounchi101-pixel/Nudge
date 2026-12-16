import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { modelProviderFactory } from "@/agent/providers";
import { runAgent } from "@/agent/run-agent";
import { closeTestDb, createTestDbClient, getDb } from "@/lib/db";
import {
  agentSettings,
  conversations,
  nudgeTestAgentSettings,
  nudgeTestConversations,
  nudgeTestPendingActions,
  nudgeTestTasks,
  nudgeTestToolCallLogs,
  pendingActions,
  tasks,
} from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import {
  ConflictError,
  ForbiddenError,
  ModelUnavailableError,
  NotFoundError,
} from "@/lib/errors";
import { AgentSettingsRepository } from "@/server/repositories/agent-settings.repository";
import { ConfirmationRepository } from "@/server/repositories/confirmation.repository";
import { ConversationRepository } from "@/server/repositories/conversation.repository";
import { TaskRepository } from "@/server/repositories/task.repository";
import { ToolCallLogRepository } from "@/server/repositories/tool-call-log.repository";
import { AgentSettingsService } from "@/server/services/agent-settings.service";
import { ConfirmationService } from "@/server/services/confirmation.service";
import { ConversationService } from "@/server/services/conversation.service";
import { TaskService } from "@/server/services/task.service";
import { ToolCallLogService } from "@/server/services/tool-call-log.service";

const SMOKE_RUN_ID = crypto.randomUUID().slice(0, 8);
const SMOKE_USER = `live-smoke-${SMOKE_RUN_ID}`;
const OTHER_USER = `live-smoke-other-${SMOKE_RUN_ID}`;

async function drainStream(response: Response): Promise<string[]> {
  const reader = response.body?.getReader();
  if (!reader) return [];
  const decoder = new TextDecoder();
  const chunks: string[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value, { stream: true });
    if (text) chunks.push(text);
  }
  return chunks;
}

describe("Phase 2 Live Gemini Smoke Test (nudge_test)", () => {
  const { db: testDb, sql: testSql } = createTestDbClient();

  const settingsRepo = new AgentSettingsRepository({
    db: testDb,
    target: "nudge_test",
  });
  const settingsService = new AgentSettingsService(settingsRepo);

  const taskRepo = new TaskRepository({ db: testDb, target: "nudge_test" });
  const taskService = new TaskService(taskRepo);

  const convRepo = new ConversationRepository({
    db: testDb,
    target: "nudge_test",
  });
  const convService = new ConversationService(convRepo);

  const confirmRepo = new ConfirmationRepository({
    db: testDb,
    target: "nudge_test",
  });
  const confirmService = new ConfirmationService(confirmRepo, taskService);

  const logRepo = new ToolCallLogRepository({
    db: testDb,
    target: "nudge_test",
  });
  const logService = new ToolCallLogService(logRepo, convService);

  const deps = {
    agentSettings: settingsService,
    conversations: convService,
    toolCallLogs: logService,
    toolsDeps: {
      taskService,
      confirmationService: confirmService,
    },
  };

  let conversationId: string | undefined;

  afterAll(async () => {
    await testDb
      .delete(nudgeTestToolCallLogs)
      .where(eq(nudgeTestToolCallLogs.userId, SMOKE_USER));
    await testDb
      .delete(nudgeTestPendingActions)
      .where(eq(nudgeTestPendingActions.userId, SMOKE_USER));
    await testDb
      .delete(nudgeTestConversations)
      .where(eq(nudgeTestConversations.userId, SMOKE_USER));
    await testDb
      .delete(nudgeTestTasks)
      .where(eq(nudgeTestTasks.userId, SMOKE_USER));
    await testDb
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, SMOKE_USER));

    await testSql.end();
    await closeTestDb();
  });

  it("1-4. verifies Gemini key presence, model initialization, generation, and streaming", async () => {
    const env = getServerEnv();
    const hasKey = Boolean(
      env.GOOGLE_GENERATIVE_AI_API_KEY || env.GEMINI_API_KEY,
    );
    expect(hasKey).toBe(true);

    const resolved = modelProviderFactory.resolve();
    expect(resolved.provider).toBe("gemini");
    expect(resolved.modelId.length).toBeGreaterThan(0);

    const out = await runAgent(
      {
        userId: SMOKE_USER,
        message: "Say hello in one short sentence without calling any tools.",
      },
      deps,
    );
    conversationId = out.conversationId;
    expect(out.provider).toBe("gemini");

    const chunks = await drainStream(out.toUIMessageStreamResponse());
    const completed = await out.waitForCompletion();

    expect(chunks.length).toBeGreaterThan(0);
    expect(completed.text.trim().length).toBeGreaterThan(0);
    console.info(
      `[LIVE-SMOKE] Model=${out.provider}:${out.modelId} StreamChunks=${chunks.length}`,
    );
  }, 60_000);

  it("5-9. executes create, list, update, complete, reopen, and confirmation-gated delete via live Gemini", async () => {
    const taskTitle = `SmokeMilk-${SMOKE_RUN_ID}`;

    // 5. Natural-language task creation
    const createOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `Create a task titled "${taskTitle}" with priority MEDIUM.`,
      },
      deps,
    );
    await drainStream(createOut.toUIMessageStreamResponse());
    const createRes = await createOut.waitForCompletion();
    expect(createRes.traces.some((t) => t.toolName === "createTask")).toBe(
      true,
    );

    // 6. Retrieve existing tasks via live Gemini + verify in nudge_test
    const listOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `List my tasks matching "${taskTitle}".`,
      },
      deps,
    );
    await drainStream(listOut.toUIMessageStreamResponse());
    const listRes = await listOut.waitForCompletion();
    expect(
      listRes.traces.some(
        (t) => t.toolName === "getAllTasks" || t.toolName === "getPendingTasks",
      ),
    ).toBe(true);

    const foundTasks = await taskService.list(SMOKE_USER, { q: taskTitle });
    expect(foundTasks).toHaveLength(1);
    const createdTask = foundTasks[0]!;

    // 7. Update task via live Gemini
    const updateOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `Update task ${createdTask.id} to HIGH priority.`,
      },
      deps,
    );
    await drainStream(updateOut.toUIMessageStreamResponse());
    const updateRes = await updateOut.waitForCompletion();
    expect(updateRes.traces.some((t) => t.toolName === "updateTask")).toBe(
      true,
    );
    const afterUpdate = await taskService.getById(SMOKE_USER, createdTask.id);
    expect(afterUpdate.priority).toBe("HIGH");

    // 8. Complete and reopen task via live Gemini
    const completeOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `Mark task ${createdTask.id} as completed.`,
      },
      deps,
    );
    await drainStream(completeOut.toUIMessageStreamResponse());
    const completeRes = await completeOut.waitForCompletion();
    expect(completeRes.traces.some((t) => t.toolName === "completeTask")).toBe(
      true,
    );
    expect(
      (await taskService.getById(SMOKE_USER, createdTask.id)).completed,
    ).toBe(true);

    const reopenOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `Reopen task ${createdTask.id} by setting completed to false.`,
      },
      deps,
    );
    await drainStream(reopenOut.toUIMessageStreamResponse());
    const reopenRes = await reopenOut.waitForCompletion();
    expect(reopenRes.traces.some((t) => t.toolName === "updateTask")).toBe(
      true,
    );
    expect(
      (await taskService.getById(SMOKE_USER, createdTask.id)).completed,
    ).toBe(false);

    // 9. Destructive-action confirmation workflow
    const delOut = await runAgent(
      {
        userId: SMOKE_USER,
        conversationId,
        message: `Delete task ${createdTask.id}.`,
      },
      deps,
    );
    await drainStream(delOut.toUIMessageStreamResponse());
    const delRes = await delOut.waitForCompletion();
    const delTrace = delRes.traces.find((t) => t.toolName === "deleteTask");
    expect(delTrace).toBeDefined();

    // Task must STILL exist before explicit confirmation
    expect(await taskService.getById(SMOKE_USER, createdTask.id)).toBeDefined();

    const pendingList = await confirmService.listPendingForConversation(
      SMOKE_USER,
      delOut.conversationId,
    );
    expect(pendingList.length).toBeGreaterThanOrEqual(1);
    const pendingId = pendingList[0]!.id;

    // Cross-user cannot confirm
    await expect(confirmService.confirm(OTHER_USER, pendingId)).rejects.toThrow(
      NotFoundError,
    );

    // Owner confirms -> deletes task
    const confirmed = await confirmService.confirm(SMOKE_USER, pendingId);
    expect(confirmed.deletedTaskId).toBe(createdTask.id);
    await expect(
      taskService.getById(SMOKE_USER, createdTask.id),
    ).rejects.toThrow(NotFoundError);

    // Single-use replay blocked
    await expect(confirmService.confirm(SMOKE_USER, pendingId)).rejects.toThrow(
      ConflictError,
    );

    // Expiry enforcement
    const tempTask = await taskService.create(SMOKE_USER, {
      title: `SmokeExpire-${SMOKE_RUN_ID}`,
      priority: "LOW",
    });
    const expPending = await confirmService.requestDeleteTask(
      SMOKE_USER,
      tempTask.id,
      delOut.conversationId,
    );
    const futureNow = new Date(expPending.expiresAt.getTime() + 60_000);
    await expect(
      confirmService.confirm(SMOKE_USER, expPending.id, futureNow),
    ).rejects.toThrow(ConflictError);
    await taskService.delete(SMOKE_USER, tempTask.id);
  }, 120_000);

  it("10-12. verifies agent disable enforcement, Classic mode independence, provider error handling, and public schema isolation", async () => {
    // 10. Disable agent server-side
    await settingsService.setEnabled(SMOKE_USER, false);
    await expect(
      runAgent({ userId: SMOKE_USER, message: "Create a task" }, deps),
    ).rejects.toThrow(ForbiddenError);

    // 11. Classic task operations remain functional while agent is disabled
    const classicTask = await taskService.create(SMOKE_USER, {
      title: `ClassicWhileDisabled-${SMOKE_RUN_ID}`,
      priority: "MEDIUM",
    });
    const completedClassic = await taskService.complete(
      SMOKE_USER,
      classicTask.id,
    );
    expect(completedClassic.completed).toBe(true);
    const reopenedClassic = await taskService.reopen(
      SMOKE_USER,
      classicTask.id,
    );
    expect(reopenedClassic.completed).toBe(false);
    await taskService.delete(SMOKE_USER, classicTask.id);

    // Re-enable agent
    await settingsService.setEnabled(SMOKE_USER, true);

    // 12. Provider/API error handling with invalid key
    const invalidResolved = modelProviderFactory.resolve({
      provider: "gemini",
      apiKey: "invalid-smoke-test-key",
    });
    const { generateText } = await import("ai");
    let caughtError: unknown = null;
    try {
      await generateText({
        model: invalidResolved.model,
        prompt: "hi",
        maxRetries: 0,
      });
    } catch (err) {
      caughtError = err;
    }
    expect(caughtError).not.toBeNull();
    const classified = modelProviderFactory.classifyError(
      "gemini",
      caughtError,
    );
    expect(classified).toBeInstanceOf(ModelUnavailableError);
    expect(classified.message).not.toContain("invalid-smoke-test-key");

    // Verify public schema has 0 smoke test records
    const publicDb = getDb();
    expect(
      await publicDb.select().from(tasks).where(eq(tasks.userId, SMOKE_USER)),
    ).toHaveLength(0);
    expect(
      await publicDb
        .select()
        .from(conversations)
        .where(eq(conversations.userId, SMOKE_USER)),
    ).toHaveLength(0);
    expect(
      await publicDb
        .select()
        .from(pendingActions)
        .where(eq(pendingActions.userId, SMOKE_USER)),
    ).toHaveLength(0);
    expect(
      await publicDb
        .select()
        .from(agentSettings)
        .where(eq(agentSettings.userId, SMOKE_USER)),
    ).toHaveLength(0);
  }, 60_000);
});
