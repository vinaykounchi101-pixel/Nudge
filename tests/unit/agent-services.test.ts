import { describe, expect, it, vi } from "vitest";
import type {
  AgentSettingsRow,
  ConversationRow,
  PendingActionRow,
  TaskRow,
} from "@/lib/db/schema";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import type { AgentSettingsRepositoryContract } from "@/server/repositories/agent-settings.repository";
import type { ConfirmationRepositoryContract } from "@/server/repositories/confirmation.repository";
import type { ConversationRepositoryContract } from "@/server/repositories/conversation.repository";
import { AgentSettingsService } from "@/server/services/agent-settings.service";
import { ConfirmationService } from "@/server/services/confirmation.service";
import { ConversationService } from "@/server/services/conversation.service";
import type { TaskService } from "@/server/services/task.service";

describe("AgentSettingsService", () => {
  it("defaults to enabled when no settings row exists and enforces disabled state", async () => {
    let stored: AgentSettingsRow | null = null;
    const repo: AgentSettingsRepositoryContract = {
      getByUserId: vi.fn(async () => stored),
      upsertEnabled: vi.fn(async (userId, enabled) => {
        stored = {
          userId,
          enabled,
          voiceLanguage: "auto",
          voiceAutoSend: false,
          voiceTtsEnabled: false,
          voiceStyle: "indian-neutral",
          updatedAt: new Date(),
        };
        return stored;
      }),
    };

    const service = new AgentSettingsService(repo);
    expect((await service.getStatus("u1")).enabled).toBe(true);
    await expect(service.assertEnabled("u1")).resolves.toBeUndefined();

    await service.setEnabled("u1", false);
    expect((await service.getStatus("u1")).enabled).toBe(false);
    await expect(service.assertEnabled("u1")).rejects.toThrow(ForbiddenError);

    await service.setEnabled("u1", true);
    await expect(service.assertEnabled("u1")).resolves.toBeUndefined();
  });
});

describe("ConversationService", () => {
  it("enforces user ownership and derives titles cleanly", async () => {
    const conv: ConversationRow = {
      id: "11111111-1111-4111-8111-111111111111",
      userId: "u1",
      title: "Buy milk",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const repo: ConversationRepositoryContract = {
      create: vi.fn(async (userId, title) => ({
        ...conv,
        userId,
        title: title ?? null,
      })),
      listByUser: vi.fn(async (userId) => (userId === "u1" ? [conv] : [])),
      findById: vi.fn(async (userId, id) =>
        userId === "u1" && id === conv.id ? conv : null,
      ),
      updateTitle: vi.fn(async (userId, id, title) =>
        userId === "u1" && id === conv.id ? { ...conv, title } : null,
      ),
      touchUpdatedAt: vi.fn(async () => undefined),
      delete: vi.fn(async (userId, id) => userId === "u1" && id === conv.id),
      addMessage: vi.fn(),
      listMessages: vi.fn(async () => []),
    };

    const service = new ConversationService(repo);
    await expect(service.getById("u2", conv.id)).rejects.toThrow(NotFoundError);
    await expect(service.delete("u2", conv.id)).rejects.toThrow(NotFoundError);

    const created = await service.getOrCreateForChat(
      "u1",
      undefined,
      "   Add task   buy milk   ",
    );
    expect(created.title).toBe("Add task buy milk");
  });
});

describe("ConfirmationService", () => {
  it("enforces ownership, expiry, and single-use confirmation", async () => {
    const now = new Date("2026-12-16T10:00:00.000Z");
    const task: TaskRow = {
      id: "22222222-2222-4222-8222-222222222222",
      userId: "u1",
      title: "Delete me",
      description: null,
      completed: false,
      dueDate: null,
      priority: "MEDIUM",
      createdAt: now,
      updatedAt: now,
    };

    let row: PendingActionRow = {
      id: "33333333-3333-4333-8333-333333333333",
      userId: "u1",
      conversationId: null,
      actionType: "DELETE_TASK",
      payload: { taskId: task.id, title: task.title },
      status: "PENDING",
      createdAt: now,
      expiresAt: new Date(now.getTime() + 10 * 60_000),
      resolvedAt: null,
    };

    const repo: ConfirmationRepositoryContract = {
      create: vi.fn(async () => row),
      findById: vi.fn(async (userId, id) =>
        userId === row.userId && id === row.id ? row : null,
      ),
      listPendingForConversation: vi.fn(async () => []),
      listForConversation: vi.fn(async () => [row]),
      transitionFromPending: vi.fn(async (userId, id, nextStatus) => {
        if (
          userId !== row.userId ||
          id !== row.id ||
          row.status !== "PENDING"
        ) {
          return null;
        }
        row = { ...row, status: nextStatus, resolvedAt: new Date() };
        return row;
      }),
    };

    const mockTaskService = {
      getById: vi.fn(async () => task),
      delete: vi.fn(async () => undefined),
    } as unknown as TaskService;

    const service = new ConfirmationService(repo, mockTaskService);

    await expect(service.confirm("u2", row.id, now)).rejects.toThrow(
      NotFoundError,
    );

    const confirmed = await service.confirm("u1", row.id, now);
    expect(confirmed.deletedTaskId).toBe(task.id);
    expect(mockTaskService.delete).toHaveBeenCalledWith("u1", task.id);

    // Single-use: second confirm fails
    await expect(service.confirm("u1", row.id, now)).rejects.toThrow(
      ConflictError,
    );

    // Expiry check
    row = {
      ...row,
      status: "PENDING",
      expiresAt: new Date(now.getTime() - 1000),
    };
    await expect(service.confirm("u1", row.id, now)).rejects.toThrow(
      ConflictError,
    );
    expect(row.status).toBe("EXPIRED");
  });
});
