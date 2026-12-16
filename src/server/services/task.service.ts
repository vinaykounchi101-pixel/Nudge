import type { TaskRow } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/errors";
import {
  taskRepository,
  type TaskRepositoryContract,
} from "@/server/repositories/task.repository";
import {
  listTasksQuerySchema,
  type CreateTaskInput,
  type ListTasksQuery,
  type UpdateTaskInput,
} from "@/validation/task.schema";

export class TaskService {
  constructor(private readonly repo: TaskRepositoryContract = taskRepository) {}

  async create(userId: string, input: CreateTaskInput): Promise<TaskRow> {
    return this.repo.create(userId, input);
  }

  async list(
    userId: string,
    query: Partial<ListTasksQuery> = {},
  ): Promise<TaskRow[]> {
    const normalized = listTasksQuerySchema.parse(query);
    return this.repo.list(userId, normalized);
  }

  async getById(userId: string, id: string): Promise<TaskRow> {
    const task = await this.repo.findById(userId, id);
    if (!task) {
      throw new NotFoundError("Task not found.");
    }
    return task;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateTaskInput,
  ): Promise<TaskRow> {
    const updated = await this.repo.update(userId, id, input);
    if (!updated) {
      throw new NotFoundError("Task not found.");
    }
    return updated;
  }

  async delete(userId: string, id: string): Promise<void> {
    const deleted = await this.repo.delete(userId, id);
    if (!deleted) {
      throw new NotFoundError("Task not found.");
    }
  }

  /**
   * Marks a task completed idempotently (FR-TASK-006).
   * If already completed, returns the existing task without error.
   */
  async complete(userId: string, id: string): Promise<TaskRow> {
    const existing = await this.getById(userId, id);
    if (existing.completed) {
      return existing;
    }

    const updated = await this.repo.update(userId, id, { completed: true });
    if (!updated) {
      throw new NotFoundError("Task not found.");
    }
    return updated;
  }

  /**
   * Reopens a completed task idempotently.
   * If already pending, returns the existing task without error.
   */
  async reopen(userId: string, id: string): Promise<TaskRow> {
    const existing = await this.getById(userId, id);
    if (!existing.completed) {
      return existing;
    }

    const updated = await this.repo.update(userId, id, { completed: false });
    if (!updated) {
      throw new NotFoundError("Task not found.");
    }
    return updated;
  }

  async getPending(userId: string, limit?: number): Promise<TaskRow[]> {
    return this.list(userId, {
      status: "pending",
      sortBy: "dueDate",
      sortOrder: "asc",
      ...(limit !== undefined ? { limit } : {}),
    });
  }
}

export const taskService = new TaskService();
