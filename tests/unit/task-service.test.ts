import { describe, expect, it, vi } from "vitest";
import type { TaskRow } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/errors";
import type { TaskRepositoryContract } from "@/server/repositories/task.repository";
import { TaskService } from "@/server/services/task.service";

function makeTask(overrides: Partial<TaskRow> = {}): TaskRow {
  const now = new Date("2026-12-16T00:00:00.000Z");
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    userId: "user-a",
    title: "Test task",
    description: null,
    completed: false,
    dueDate: null,
    priority: "MEDIUM",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockRepo(
  overrides: Partial<TaskRepositoryContract> = {},
): TaskRepositoryContract {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    list: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("TaskService (unit, mocked repository)", () => {
  it("creates and retrieves a task scoped by userId (FR-TASK-001, FR-TASK-003)", async () => {
    const task = makeTask();
    const repo = createMockRepo({
      create: vi.fn().mockResolvedValue(task),
      findById: vi.fn().mockResolvedValue(task),
    });
    const service = new TaskService(repo);

    const created = await service.create("user-a", {
      title: "Test task",
      priority: "MEDIUM",
    });
    expect(created).toEqual(task);
    expect(repo.create).toHaveBeenCalledWith("user-a", {
      title: "Test task",
      priority: "MEDIUM",
    });

    const fetched = await service.getById("user-a", task.id);
    expect(fetched).toEqual(task);
  });

  it("throws NotFoundError when task is missing or owned by another user", async () => {
    const repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue(false),
    });
    const service = new TaskService(repo);

    await expect(service.getById("user-b", "missing-id")).rejects.toThrow(
      NotFoundError,
    );
    await expect(
      service.update("user-b", "missing-id", { title: "Hack" }),
    ).rejects.toThrow(NotFoundError);
    await expect(service.delete("user-b", "missing-id")).rejects.toThrow(
      NotFoundError,
    );
  });

  it("completes and reopens tasks idempotently (FR-TASK-006)", async () => {
    const pendingTask = makeTask({ completed: false });
    const completedTask = makeTask({ completed: true });

    const updateMock = vi
      .fn()
      .mockResolvedValueOnce(completedTask)
      .mockResolvedValueOnce(pendingTask);

    const findByIdMock = vi
      .fn()
      .mockResolvedValueOnce(pendingTask) // complete() when pending
      .mockResolvedValueOnce(completedTask) // complete() when already completed
      .mockResolvedValueOnce(completedTask) // reopen() when completed
      .mockResolvedValueOnce(pendingTask); // reopen() when already pending

    const repo = createMockRepo({
      findById: findByIdMock,
      update: updateMock,
    });
    const service = new TaskService(repo);

    const firstComplete = await service.complete("user-a", pendingTask.id);
    expect(firstComplete.completed).toBe(true);
    expect(updateMock).toHaveBeenCalledTimes(1);

    const secondComplete = await service.complete("user-a", pendingTask.id);
    expect(secondComplete.completed).toBe(true);
    expect(updateMock).toHaveBeenCalledTimes(1); // idempotent: no redundant write

    const firstReopen = await service.reopen("user-a", pendingTask.id);
    expect(firstReopen.completed).toBe(false);
    expect(updateMock).toHaveBeenCalledTimes(2);

    const secondReopen = await service.reopen("user-a", pendingTask.id);
    expect(secondReopen.completed).toBe(false);
    expect(updateMock).toHaveBeenCalledTimes(2); // idempotent: no redundant write
  });

  it("lists pending tasks sorted by dueDate asc (FR-TASK-007)", async () => {
    const repo = createMockRepo({
      list: vi.fn().mockResolvedValue([]),
    });
    const service = new TaskService(repo);

    await service.getPending("user-a", 10);

    expect(repo.list).toHaveBeenCalledWith("user-a", {
      status: "pending",
      sortBy: "dueDate",
      sortOrder: "asc",
      limit: 10,
    });
  });
});
