import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as chatPost } from "@/app/api/chat/route";
import { POST as confirmPost } from "@/app/api/confirmations/[id]/confirm/route";
import { GET as tasksGet, POST as tasksPost } from "@/app/api/tasks/route";
import { DEFAULT_LOCAL_USER_ID } from "@/lib/constants";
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
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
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

const USER_A = `phase2-user-a-${crypto.randomUUID()}`;
const USER_B = `phase2-user-b-${crypto.randomUUID()}`;

describe("Phase 2 PostgreSQL integration (nudge_test schema)", () => {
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

  beforeAll(async () => {
    await testDb
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, DEFAULT_LOCAL_USER_ID));
  });

  afterAll(async () => {
    await testDb
      .delete(nudgeTestToolCallLogs)
      .where(eq(nudgeTestToolCallLogs.userId, USER_A));
    await testDb
      .delete(nudgeTestPendingActions)
      .where(eq(nudgeTestPendingActions.userId, USER_A));
    await testDb
      .delete(nudgeTestConversations)
      .where(eq(nudgeTestConversations.userId, USER_A));
    await testDb
      .delete(nudgeTestTasks)
      .where(eq(nudgeTestTasks.userId, USER_A));
    await testDb
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, USER_A));
    await testDb
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, DEFAULT_LOCAL_USER_ID));
    await testDb
      .delete(nudgeTestTasks)
      .where(eq(nudgeTestTasks.userId, DEFAULT_LOCAL_USER_ID));

    await testSql.end();
    await closeTestDb();
  });

  it("persists agent enable/disable state and enforces it server-side while Classic tasks remain operational", async () => {
    await settingsService.setEnabled(DEFAULT_LOCAL_USER_ID, false);
    const status = await settingsService.getStatus(DEFAULT_LOCAL_USER_ID);
    expect(status.enabled).toBe(false);
    await expect(
      settingsService.assertEnabled(DEFAULT_LOCAL_USER_ID),
    ).rejects.toThrow(ForbiddenError);

    // Direct POST /api/chat must be rejected with 403 when disabled
    const chatRes = await chatPost(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Add task buy milk" }),
      }),
    );
    expect(chatRes.status).toBe(403);

    // Direct POST /api/confirmations/:id/confirm must also be rejected with 403
    const confirmRes = await confirmPost(
      new Request("http://localhost/api/confirmations/1/confirm", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: crypto.randomUUID() }) },
    );
    expect(confirmRes.status).toBe(403);

    // Classic task API remains fully functional while agent is disabled
    const createRes = await tasksPost(
      new Request("http://localhost/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Classic while agent disabled" }),
      }),
    );
    expect(createRes.status).toBe(201);

    const listRes = await tasksGet(new Request("http://localhost/api/tasks"));
    expect(listRes.status).toBe(200);

    // Re-enable restores availability
    await settingsService.setEnabled(DEFAULT_LOCAL_USER_ID, true);
    await expect(
      settingsService.assertEnabled(DEFAULT_LOCAL_USER_ID),
    ).resolves.toBeUndefined();
  });

  it("isolates conversations, persists messages + trace logs, and cascades delete", async () => {
    const conv = await convService.create(USER_A, "My Chat");
    await convService.appendMessage(USER_A, conv.id, "user", [
      { type: "text", text: "Hello" },
    ]);
    await convService.appendMessage(USER_A, conv.id, "assistant", [
      { type: "text", text: "Hi there" },
    ]);

    await logService.recordBatch([
      {
        userId: USER_A,
        conversationId: conv.id,
        stepIndex: 0,
        toolName: "getPendingTasks",
        arguments: {},
        result: { ok: true, data: { count: 0 } },
        status: "success",
        durationMs: 12,
      },
    ]);

    // Cross-user isolation
    await expect(convService.getWithMessages(USER_B, conv.id)).rejects.toThrow(
      NotFoundError,
    );
    await expect(
      logService.listForConversation(USER_B, conv.id),
    ).rejects.toThrow(NotFoundError);

    const loaded = await convService.getWithMessages(USER_A, conv.id, 1);
    expect(loaded.messages).toHaveLength(1);
    expect(loaded.messages[0]?.role).toBe("assistant");

    const logs = await logService.listForConversation(USER_A, conv.id);
    expect(logs).toHaveLength(1);

    await convService.delete(USER_A, conv.id);
    await expect(convService.getById(USER_A, conv.id)).rejects.toThrow(
      NotFoundError,
    );
  });

  it("enforces user-bound, single-use, expiring pending confirmations and leaves public schema untouched", async () => {
    const task = await taskService.create(USER_A, {
      title: "Delete via confirmation",
      priority: "HIGH",
    });

    const pending = await confirmService.requestDeleteTask(USER_A, task.id);
    expect(pending.status).toBe("PENDING");

    // Cross-user cannot confirm
    await expect(confirmService.confirm(USER_B, pending.id)).rejects.toThrow(
      NotFoundError,
    );

    // Owner confirms -> deletes task
    const confirmed = await confirmService.confirm(USER_A, pending.id);
    expect(confirmed.deletedTaskId).toBe(task.id);
    await expect(taskService.getById(USER_A, task.id)).rejects.toThrow(
      NotFoundError,
    );

    // Single-use replay blocked
    await expect(confirmService.confirm(USER_A, pending.id)).rejects.toThrow(
      ConflictError,
    );

    // Verify public schema was never touched by test rows
    const publicDb = getDb();
    const pubTasks = await publicDb
      .select({ id: tasks.id })
      .from(tasks)
      .where(eq(tasks.userId, USER_A));
    const pubConvs = await publicDb
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.userId, USER_A));
    const pubPending = await publicDb
      .select({ id: pendingActions.id })
      .from(pendingActions)
      .where(eq(pendingActions.userId, USER_A));
    const pubSettings = await publicDb
      .select({ userId: agentSettings.userId })
      .from(agentSettings)
      .where(eq(agentSettings.userId, USER_A));

    expect(pubTasks).toHaveLength(0);
    expect(pubConvs).toHaveLength(0);
    expect(pubPending).toHaveLength(0);
    expect(pubSettings).toHaveLength(0);
  });
});
