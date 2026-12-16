import { describe, expect, it } from "vitest";
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from "@/validation/task.schema";

describe("task Zod validation schemas (FR-TASK-001, FR-TASK-004, FR-TASK-008)", () => {
  it("validates createTaskSchema with defaults and trimmed values", () => {
    const parsed = createTaskSchema.parse({
      title: "  Buy groceries  ",
    });

    expect(parsed.title).toBe("Buy groceries");
    expect(parsed.priority).toBe("MEDIUM");
    expect(parsed.dueDate).toBeUndefined();
    expect(parsed.description).toBeUndefined();
  });

  it("rejects empty or oversized titles and invalid dueDate", () => {
    const emptyTitle = createTaskSchema.safeParse({ title: "   " });
    expect(emptyTitle.success).toBe(false);

    const longTitle = createTaskSchema.safeParse({ title: "a".repeat(201) });
    expect(longTitle.success).toBe(false);

    const badDate = createTaskSchema.safeParse({
      title: "Valid",
      dueDate: "tomorrow-maybe",
    });
    expect(badDate.success).toBe(false);
  });

  it("parses valid ISO 8601 dueDate into a Date", () => {
    const parsed = createTaskSchema.parse({
      title: "Submit report",
      dueDate: "2026-12-20T17:00:00.000Z",
      priority: "HIGH",
    });

    expect(parsed.dueDate).toBeInstanceOf(Date);
    expect(parsed.dueDate?.toISOString()).toBe("2026-12-20T17:00:00.000Z");
    expect(parsed.priority).toBe("HIGH");
  });

  it("rejects empty updateTaskSchema body and allows clearing dueDate or reopening", () => {
    const empty = updateTaskSchema.safeParse({});
    expect(empty.success).toBe(false);

    const clearAndReopen = updateTaskSchema.parse({
      dueDate: null,
      completed: false,
    });
    expect(clearAndReopen.dueDate).toBeNull();
    expect(clearAndReopen.completed).toBe(false);
  });

  it("validates listTasksQuerySchema defaults and filters", () => {
    const defaults = listTasksQuerySchema.parse({});
    expect(defaults.status).toBe("all");
    expect(defaults.sortBy).toBe("createdAt");
    expect(defaults.sortOrder).toBe("desc");

    const filtered = listTasksQuerySchema.parse({
      status: "pending",
      priority: "HIGH",
      q: "milk",
      sortBy: "dueDate",
      sortOrder: "asc",
      limit: "25",
    });
    expect(filtered.status).toBe("pending");
    expect(filtered.priority).toBe("HIGH");
    expect(filtered.limit).toBe(25);
  });

  it("validates taskIdParamSchema UUID format", () => {
    expect(
      taskIdParamSchema.safeParse({
        id: "550e8400-e29b-41d4-a716-446655440000",
      }).success,
    ).toBe(true);
    expect(taskIdParamSchema.safeParse({ id: "not-a-uuid" }).success).toBe(
      false,
    );
  });
});
