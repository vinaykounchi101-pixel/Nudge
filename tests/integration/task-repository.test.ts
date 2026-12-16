import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createTestDbClient } from "@/lib/db";
import { nudgeTestTasks } from "@/lib/db/schema";
import { TaskRepository } from "@/server/repositories/task.repository";

describe("TaskRepository PostgreSQL integration (nudge_test)", () => {
  const { db, sql } = createTestDbClient();
  const repo = new TaskRepository({ db, target: "nudge_test" });
  const createdIds: string[] = [];

  afterAll(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(nudgeTestTasks)
        .where(inArray(nudgeTestTasks.id, createdIds));
    }
    await sql.end();
  });

  it("supports create, findById, update, delete, filters, sorting, and user isolation (FR-TASK-001..010)", async () => {
    const runTag = crypto.randomUUID();
    const userA = `test-user-a-${runTag}`;
    const userB = `test-user-b-${runTag}`;

    // Create tasks for User A and User B
    const t1 = await repo.create(userA, {
      title: `Buy milk ${runTag}`,
      description: "2% organic 100% fresh",
      priority: "HIGH",
      dueDate: new Date("2026-12-20T10:00:00.000Z"),
    });
    const t2 = await repo.create(userA, {
      title: `Read book ${runTag}`,
      description: "Chapter 3",
      priority: "LOW",
      dueDate: new Date("2026-12-25T10:00:00.000Z"),
    });
    const t3 = await repo.create(userB, {
      title: `User B secret ${runTag}`,
      priority: "HIGH",
    });

    createdIds.push(t1.id, t2.id, t3.id);

    // Cross-user isolation (FR-TASK-010)
    expect(await repo.findById(userB, t1.id)).toBeNull();
    expect(await repo.findById(userA, t3.id)).toBeNull();
    expect(await repo.update(userB, t1.id, { title: "Hijack" })).toBeNull();
    expect(await repo.delete(userB, t1.id)).toBe(false);

    // Filter by status, priority, search q (including literal %)
    const highTasks = await repo.list(userA, {
      status: "pending",
      priority: "HIGH",
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    expect(highTasks.map((t) => t.id)).toEqual([t1.id]);

    const percentSearch = await repo.list(userA, {
      status: "all",
      q: "100%",
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    expect(percentSearch.map((t) => t.id)).toEqual([t1.id]);

    // Sort by priority desc (HIGH before LOW)
    const byPriority = await repo.list(userA, {
      status: "all",
      sortBy: "priority",
      sortOrder: "desc",
    });
    expect(byPriority.map((t) => t.id)).toEqual([t1.id, t2.id]);

    // Partial update: clear dueDate, mark completed, then reopen
    const completed = await repo.update(userA, t1.id, {
      completed: true,
      dueDate: null,
    });
    expect(completed?.completed).toBe(true);
    expect(completed?.dueDate).toBeNull();

    const reopened = await repo.update(userA, t1.id, { completed: false });
    expect(reopened?.completed).toBe(false);

    // Verify public.tasks remained completely untouched
    const publicRows = await sql`
      SELECT id FROM "public"."tasks"
      WHERE user_id IN (${userA}, ${userB})
    `;
    expect(publicRows).toHaveLength(0);

    // Delete t2
    expect(await repo.delete(userA, t2.id)).toBe(true);
    expect(await repo.findById(userA, t2.id)).toBeNull();
  });
});
