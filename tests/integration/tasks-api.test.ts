import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { GET as listTasks, POST as createTask } from "@/app/api/tasks/route";
import {
  DELETE as deleteTask,
  GET as getTaskById,
  PATCH as updateTask,
} from "@/app/api/tasks/[id]/route";
import { POST as completeTask } from "@/app/api/tasks/[id]/complete/route";
import { closeTestDb, createTestDbClient } from "@/lib/db";
import { nudgeTestTasks } from "@/lib/db/schema";

describe("Tasks REST API integration (nudge_test)", () => {
  const { db, sql } = createTestDbClient();
  const createdIds: string[] = [];

  afterAll(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(nudgeTestTasks)
        .where(inArray(nudgeTestTasks.id, createdIds));
    }
    await sql.end();
    await closeTestDb();
  });

  it("handles full CRUD lifecycle, validation errors, idempotent complete, reopen, and leaves public untouched", async () => {
    const tag = crypto.randomUUID();

    // 1. Validation error on invalid POST body (FR-TASK-008, FR-TASK-009)
    const badCreateRes = await createTask(
      new Request("http://localhost/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "" }),
      }),
    );
    expect(badCreateRes.status).toBe(400);
    expect(badCreateRes.headers.get("x-request-id")).toBeTruthy();
    const badCreateBody = await badCreateRes.json();
    expect(badCreateBody.error.code).toBe("VALIDATION_ERROR");

    // 2. Malformed JSON returns 400 VALIDATION_ERROR
    const malformedRes = await createTask(
      new Request("http://localhost/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    expect(malformedRes.status).toBe(400);

    // 3. Create task -> 201 (FR-TASK-001)
    const createRes = await createTask(
      new Request("http://localhost/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: `API Task ${tag}`,
          description: "Verify CRUD",
          priority: "HIGH",
          dueDate: "2026-12-22T12:00:00.000Z",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const { task: created } = await createRes.json();
    createdIds.push(created.id);
    expect(created.title).toBe(`API Task ${tag}`);
    expect(created.completed).toBe(false);
    expect(created.priority).toBe("HIGH");

    // 4. List tasks with filters -> 200 (FR-TASK-002)
    const listRes = await listTasks(
      new Request(
        `http://localhost/api/tasks?status=pending&priority=HIGH&q=${encodeURIComponent(tag)}`,
      ),
    );
    expect(listRes.status).toBe(200);
    const { tasks } = await listRes.json();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(created.id);

    // 5. Get by ID -> 200 & missing ID -> 404 (FR-TASK-003)
    const getRes = await getTaskById(
      new Request(`http://localhost/api/tasks/${created.id}`),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(getRes.status).toBe(200);

    const missingId = "550e8400-e29b-41d4-a716-446655440099";
    const notFoundRes = await getTaskById(
      new Request(`http://localhost/api/tasks/${missingId}`),
      { params: Promise.resolve({ id: missingId }) },
    );
    expect(notFoundRes.status).toBe(404);
    const notFoundBody = await notFoundRes.json();
    expect(notFoundBody.error.code).toBe("NOT_FOUND");

    // 6. Empty PATCH body -> 400 (FR-TASK-004)
    const emptyPatchRes = await updateTask(
      new Request(`http://localhost/api/tasks/${created.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(emptyPatchRes.status).toBe(400);

    // 7. Partial PATCH -> 200 (FR-TASK-004)
    const patchRes = await updateTask(
      new Request(`http://localhost/api/tasks/${created.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: `API Task Updated ${tag}`,
          priority: "LOW",
        }),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(patchRes.status).toBe(200);
    const { task: patched } = await patchRes.json();
    expect(patched.title).toBe(`API Task Updated ${tag}`);
    expect(patched.priority).toBe("LOW");

    // 8. Complete idempotently -> 200 (FR-TASK-006)
    const completeRes1 = await completeTask(
      new Request(`http://localhost/api/tasks/${created.id}/complete`, {
        method: "POST",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(completeRes1.status).toBe(200);
    expect((await completeRes1.json()).task.completed).toBe(true);

    const completeRes2 = await completeTask(
      new Request(`http://localhost/api/tasks/${created.id}/complete`, {
        method: "POST",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(completeRes2.status).toBe(200);
    expect((await completeRes2.json()).task.completed).toBe(true);

    // 9. Reopen via PATCH { completed: false } -> 200
    const reopenRes = await updateTask(
      new Request(`http://localhost/api/tasks/${created.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ completed: false }),
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(reopenRes.status).toBe(200);
    expect((await reopenRes.json()).task.completed).toBe(false);

    // 10. Verify public.tasks has 0 matching rows
    const publicMatches = await sql`
      SELECT id FROM "public"."tasks"
      WHERE title LIKE ${`%${tag}%`}
    `;
    expect(publicMatches).toHaveLength(0);

    // 11. Delete -> 204, subsequent GET -> 404 (FR-TASK-005)
    const deleteRes = await deleteTask(
      new Request(`http://localhost/api/tasks/${created.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(deleteRes.status).toBe(204);

    const afterDeleteRes = await getTaskById(
      new Request(`http://localhost/api/tasks/${created.id}`),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(afterDeleteRes.status).toBe(404);
  });
});
