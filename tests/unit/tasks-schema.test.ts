import { getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import {
  getTasksSchemaForTarget,
  nudgeTestTasks,
  taskPriorityEnum,
  tasks,
} from "@/lib/db/schema";

describe("tasks Drizzle schema", () => {
  it("defines the approved tasks table name, priority enum, and columns", () => {
    expect(getTableName(tasks)).toBe("tasks");
    expect(taskPriorityEnum.enumValues).toEqual(["LOW", "MEDIUM", "HIGH"]);
    expect(Object.keys(tasks)).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "title",
        "description",
        "completed",
        "dueDate",
        "priority",
        "createdAt",
        "updatedAt",
      ]),
    );
  });

  it("qualifies nudgeTestTasks to the nudge_test schema", () => {
    expect(getTableConfig(tasks).schema).toBeUndefined();
    expect(getTableConfig(nudgeTestTasks).schema).toBe("nudge_test");
    expect(getTasksSchemaForTarget("nudge_test").tasks).toBe(nudgeTestTasks);
    expect(getTasksSchemaForTarget("public").tasks).toBe(tasks);
  });
});
