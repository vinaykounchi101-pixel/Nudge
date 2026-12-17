import { describe, expect, it } from "vitest";
import { buildTaskTools } from "@/agent/tools";
import { GET as healthGet } from "@/app/api/health/route";
import { confirmationService } from "@/server/services/confirmation.service";
import { conversationService } from "@/server/services/conversation.service";
import { taskService } from "@/server/services/task.service";

const hasTestDb = Boolean(process.env.DATABASE_URL_TEST);

describe.skipIf(!hasTestDb)(
  "Agent Tools & Health PostgreSQL integration (nudge_test)",
  () => {
    it("executes all 7 approved agent tools against nudge_test services and enforces confirmation safety", async () => {
      const userId = `tool-int-${crypto.randomUUID()}`;
      const conv = await conversationService.create(userId, "Tool integration");
      const tools = buildTaskTools({
        userId,
        conversationId: conv.id,
        now: new Date(),
        timezone: "Asia/Kolkata",
      });

      let createdTaskId: string | null = null;
      let secondTaskId: string | null = null;

      try {
        const execOpts = {
          toolCallId: "int-call",
          messages: [],
          context: {},
        };

        // 1. createTask
        const c1 = (await tools.createTask.execute!(
          { title: "Tool Integration Task 1", priority: "HIGH" },
          execOpts,
        )) as { ok: boolean; data: { task: { id: string; title: string } } };
        expect(c1.ok).toBe(true);
        createdTaskId = c1.data.task.id;

        const c2 = (await tools.createTask.execute!(
          { title: "Tool Integration Task 2", priority: "LOW" },
          execOpts,
        )) as { ok: boolean; data: { task: { id: string } } };
        expect(c2.ok).toBe(true);
        secondTaskId = c2.data.task.id;

        // 2. getAllTasks & getPendingTasks & getTaskById
        const all = (await tools.getAllTasks.execute!({}, execOpts)) as {
          ok: boolean;
          data: { tasks: { id: string }[] };
        };
        expect(all.ok).toBe(true);
        expect(all.data.tasks.length).toBe(2);

        const pending = (await tools.getPendingTasks.execute!(
          {},
          execOpts,
        )) as { ok: boolean; data: { tasks: { id: string }[] } };
        expect(pending.ok).toBe(true);
        expect(pending.data.tasks.length).toBe(2);

        const single = (await tools.getTaskById.execute!(
          { id: createdTaskId },
          execOpts,
        )) as { ok: boolean; data: { task: { id: string; title: string } } };
        expect(single.ok).toBe(true);
        expect(single.data.task.title).toBe("Tool Integration Task 1");

        // 3. updateTask & completeTask
        const upd = (await tools.updateTask.execute!(
          {
            id: createdTaskId,
            title: "Updated Tool Task 1",
            priority: "MEDIUM",
          },
          execOpts,
        )) as {
          ok: boolean;
          data: { task: { title: string; priority: string } };
        };
        expect(upd.ok).toBe(true);
        expect(upd.data.task.title).toBe("Updated Tool Task 1");

        const comp = (await tools.completeTask.execute!(
          { id: createdTaskId },
          execOpts,
        )) as { ok: boolean; data: { task: { completed: boolean } } };
        expect(comp.ok).toBe(true);
        expect(comp.data.task.completed).toBe(true);

        // 4. deleteTask creates pending_actions without deleting directly
        const del1 = (await tools.deleteTask.execute!(
          { id: createdTaskId },
          execOpts,
        )) as {
          ok: boolean;
          data: { status: string; confirmationId: string };
        };
        expect(del1.ok).toBe(true);
        expect(del1.data.status).toBe("confirmation_required");

        // Task still exists before confirmation
        const stillThere = await taskService.getById(userId, createdTaskId);
        expect(stillThere.id).toBe(createdTaskId);

        // Confirm once -> deletes task; second confirm -> ConflictError
        await confirmationService.confirm(userId, del1.data.confirmationId);
        await expect(
          confirmationService.confirm(userId, del1.data.confirmationId),
        ).rejects.toThrow();
        createdTaskId = null;

        // 5. Cancel path never deletes task
        const del2 = (await tools.deleteTask.execute!(
          { id: secondTaskId },
          execOpts,
        )) as { ok: boolean; data: { confirmationId: string } };
        await confirmationService.cancel(userId, del2.data.confirmationId);
        const preserved = await taskService.getById(userId, secondTaskId);
        expect(preserved.id).toBe(secondTaskId);
      } finally {
        if (createdTaskId) {
          await taskService.delete(userId, createdTaskId).catch(() => {});
        }
        if (secondTaskId) {
          await taskService.delete(userId, secondTaskId).catch(() => {});
        }
        await conversationService.delete(userId, conv.id).catch(() => {});
      }
    });

    it("returns 200 OK from GET /api/health", async () => {
      const res = await healthGet();
      expect(res.status).toBe(200);
    });
  },
);
