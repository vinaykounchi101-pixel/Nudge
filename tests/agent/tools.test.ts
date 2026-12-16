import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { APPROVED_TOOL_NAMES, buildTaskTools } from "@/agent/tools";
import type { PendingActionRow, TaskRow } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/errors";
import type { ConfirmationService } from "@/server/services/confirmation.service";
import type { TaskService } from "@/server/services/task.service";

const SAMPLE_TASK_ID = "11111111-1111-4111-8111-111111111111";
const SAMPLE_CONFIRM_ID = "22222222-2222-4222-8222-222222222222";

function makeTask(overrides: Partial<TaskRow> = {}): TaskRow {
  const now = new Date("2026-12-16T10:00:00.000Z");
  return {
    id: SAMPLE_TASK_ID,
    userId: "user-1",
    title: "Buy milk",
    description: null,
    completed: false,
    dueDate: null,
    priority: "MEDIUM",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("Agent task tools", () => {
  it("exposes exactly the 7 approved tools and never includes userId in schemas", () => {
    const tools = buildTaskTools({
      userId: "user-1",
      now: new Date(),
      timezone: "Asia/Kolkata",
    });

    expect(Object.keys(tools).sort()).toEqual([...APPROVED_TOOL_NAMES].sort());

    for (const [name, t] of Object.entries(tools)) {
      const schemaStr = JSON.stringify(
        (t as { inputSchema?: { shape?: Record<string, unknown> } }).inputSchema
          ?.shape ?? {},
      );
      expect(schemaStr, `Tool ${name} must not expose userId`).not.toContain(
        "userId",
      );
    }
  });

  it("enforces architectural boundary: tools never import repositories or db", () => {
    const toolsDir = join(process.cwd(), "src", "agent", "tools");
    const files = readdirSync(toolsDir).filter((f) => f.endsWith(".ts"));

    for (const file of files) {
      const content = readFileSync(join(toolsDir, file), "utf8");
      expect(content).not.toContain("@/server/repositories");
      expect(content).not.toContain("@/lib/db");
    }
  });

  it("executes createTask, getAllTasks, getTaskById, updateTask, completeTask, getPendingTasks, and deleteTask", async () => {
    const task = makeTask();
    const pendingRow: PendingActionRow = {
      id: SAMPLE_CONFIRM_ID,
      userId: "user-1",
      conversationId: "conv-1",
      actionType: "DELETE_TASK",
      payload: { taskId: task.id, title: task.title },
      status: "PENDING",
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 600_000),
      resolvedAt: null,
    };

    const mockTaskService = {
      create: vi.fn(async () => task),
      list: vi.fn(async () => [task]),
      getById: vi.fn(async () => task),
      update: vi.fn(async () => ({ ...task, priority: "HIGH" as const })),
      complete: vi.fn(async () => ({ ...task, completed: true })),
      getPending: vi.fn(async () => [task]),
      delete: vi.fn(async () => undefined),
    } as unknown as TaskService;

    const mockConfirmService = {
      requestDeleteTask: vi.fn(async () => pendingRow),
    } as unknown as ConfirmationService;

    const traces: string[] = [];
    const tools = buildTaskTools(
      {
        userId: "user-1",
        conversationId: "conv-1",
        now: new Date(),
        timezone: "Asia/Kolkata",
        onToolTrace: (entry) => traces.push(entry.toolName),
      },
      {
        taskService: mockTaskService,
        confirmationService: mockConfirmService,
      },
    );

    const exec = async <TInput, TOutput>(
      t: {
        execute?: (
          input: TInput,
          opts: never,
        ) => PromiseLike<TOutput> | AsyncIterable<TOutput> | TOutput;
      },
      input: TInput,
    ) => t.execute!(input, {} as never);

    const created = await exec(tools.createTask, {
      title: "Buy milk",
      priority: "MEDIUM",
    });
    expect(created).toMatchObject({ ok: true });

    const listed = await exec(tools.getAllTasks, { search: "milk" });
    expect(listed).toMatchObject({ ok: true, data: { count: 1 } });

    const fetched = await exec(tools.getTaskById, { id: SAMPLE_TASK_ID });
    expect(fetched).toMatchObject({ ok: true });

    const updated = await exec(tools.updateTask, {
      id: SAMPLE_TASK_ID,
      priority: "HIGH",
    });
    expect(updated).toMatchObject({
      ok: true,
      data: { task: { priority: "HIGH" } },
    });

    const completed = await exec(tools.completeTask, { id: SAMPLE_TASK_ID });
    expect(completed).toMatchObject({
      ok: true,
      data: { task: { completed: true } },
    });

    const pending = await exec(tools.getPendingTasks, { limit: 10 });
    expect(pending).toMatchObject({ ok: true, data: { count: 1 } });

    const del = await exec(tools.deleteTask, { id: SAMPLE_TASK_ID });
    expect(del).toMatchObject({
      ok: true,
      data: {
        status: "confirmation_required",
        confirmationId: SAMPLE_CONFIRM_ID,
      },
    });
    expect(mockTaskService.delete).not.toHaveBeenCalled();
    expect(traces).toHaveLength(7);
  });

  it("converts invalid arguments and NotFoundError into ok: false envelopes", async () => {
    const mockTaskService = {
      getById: vi.fn(async () => {
        throw new NotFoundError("Task not found.");
      }),
    } as unknown as TaskService;

    const tools = buildTaskTools(
      {
        userId: "user-1",
        now: new Date(),
        timezone: "Asia/Kolkata",
      },
      { taskService: mockTaskService },
    );

    const invalid = await tools.getTaskById.execute!(
      { id: "not-a-uuid" },
      {} as never,
    );
    expect(invalid).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });

    const missing = await tools.getTaskById.execute!(
      { id: SAMPLE_TASK_ID },
      {} as never,
    );
    expect(missing).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND", message: "Task not found." },
    });
  });
});
