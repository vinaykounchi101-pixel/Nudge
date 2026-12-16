import type { PendingActionRow } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import {
  confirmationRepository,
  type ConfirmationRepositoryContract,
} from "@/server/repositories/confirmation.repository";
import { taskService, type TaskService } from "./task.service";

export interface ConfirmDeleteResult {
  confirmation: PendingActionRow;
  deletedTaskId: string;
  title: string;
}

export class ConfirmationService {
  constructor(
    private readonly repo: ConfirmationRepositoryContract = confirmationRepository,
    private readonly tasks: TaskService = taskService,
  ) {}

  async requestDeleteTask(
    userId: string,
    taskId: string,
    conversationId?: string,
    now = new Date(),
  ): Promise<PendingActionRow> {
    const task = await this.tasks.getById(userId, taskId);
    const ttlMinutes = getServerEnv().PENDING_ACTION_TTL_MINUTES;
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60_000);

    return this.repo.create({
      userId,
      conversationId: conversationId ?? null,
      actionType: "DELETE_TASK",
      payload: {
        taskId: task.id,
        title: task.title,
      },
      expiresAt,
    });
  }

  async confirm(
    userId: string,
    confirmationId: string,
    now = new Date(),
  ): Promise<ConfirmDeleteResult> {
    const existing = await this.repo.findById(userId, confirmationId);
    if (!existing) {
      throw new NotFoundError("Confirmation request not found.");
    }

    if (existing.status !== "PENDING") {
      throw new ConflictError(
        `Confirmation request is already ${existing.status.toLowerCase()}.`,
      );
    }

    if (existing.expiresAt.getTime() <= now.getTime()) {
      await this.repo.transitionFromPending(userId, confirmationId, "EXPIRED");
      throw new ConflictError("Confirmation request has expired.");
    }

    if (existing.actionType !== "DELETE_TASK") {
      throw new ValidationError("Unsupported pending action type.");
    }

    const taskId = existing.payload.taskId;
    const title =
      typeof existing.payload.title === "string"
        ? existing.payload.title
        : "Task";

    if (typeof taskId !== "string" || taskId.length === 0) {
      throw new ValidationError("Pending action payload is missing taskId.");
    }

    const confirmed = await this.repo.transitionFromPending(
      userId,
      confirmationId,
      "CONFIRMED",
    );
    if (!confirmed) {
      throw new ConflictError(
        "Confirmation request has already been resolved.",
      );
    }

    await this.tasks.delete(userId, taskId);

    return {
      confirmation: confirmed,
      deletedTaskId: taskId,
      title,
    };
  }

  async cancel(
    userId: string,
    confirmationId: string,
    now = new Date(),
  ): Promise<PendingActionRow> {
    const existing = await this.repo.findById(userId, confirmationId);
    if (!existing) {
      throw new NotFoundError("Confirmation request not found.");
    }

    if (existing.status !== "PENDING") {
      throw new ConflictError(
        `Confirmation request is already ${existing.status.toLowerCase()}.`,
      );
    }

    if (existing.expiresAt.getTime() <= now.getTime()) {
      await this.repo.transitionFromPending(userId, confirmationId, "EXPIRED");
      throw new ConflictError("Confirmation request has expired.");
    }

    const cancelled = await this.repo.transitionFromPending(
      userId,
      confirmationId,
      "CANCELLED",
    );
    if (!cancelled) {
      throw new ConflictError(
        "Confirmation request has already been resolved.",
      );
    }

    return cancelled;
  }

  async listPendingForConversation(
    userId: string,
    conversationId: string,
  ): Promise<PendingActionRow[]> {
    return this.repo.listPendingForConversation(userId, conversationId);
  }

  async listForConversation(
    userId: string,
    conversationId: string,
    now = new Date(),
  ): Promise<PendingActionRow[]> {
    const rows = await this.repo.listForConversation(userId, conversationId);
    return rows.map((row) =>
      row.status === "PENDING" && row.expiresAt.getTime() <= now.getTime()
        ? { ...row, status: "EXPIRED" }
        : row,
    );
  }
}

export const confirmationService = new ConfirmationService();
