import {
  boolean,
  index,
  pgEnum,
  pgSchema,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { DEFAULT_LOCAL_USER_ID } from "@/lib/constants";

export type DbSchemaTarget = "public" | "nudge_test";

const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"] as const;
const nudgeTestSchema = pgSchema("nudge_test");

export const taskPriorityEnum = pgEnum("task_priority", PRIORITY_VALUES);
export const nudgeTestTaskPriorityEnum = nudgeTestSchema.enum(
  "task_priority",
  PRIORITY_VALUES,
);

function buildTaskColumns(
  priorityEnum: typeof taskPriorityEnum | typeof nudgeTestTaskPriorityEnum,
) {
  return {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    completed: boolean("completed").notNull().default(false),
    dueDate: timestamp("due_date", { withTimezone: true, mode: "date" }),
    priority: priorityEnum("priority").notNull().default("MEDIUM"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  };
}

export const tasks = pgTable(
  "tasks",
  buildTaskColumns(taskPriorityEnum),
  (table) => [
    index("tasks_user_completed_idx").on(table.userId, table.completed),
    index("tasks_user_due_date_idx").on(table.userId, table.dueDate),
  ],
);

export const nudgeTestTasks = nudgeTestSchema.table(
  "tasks",
  buildTaskColumns(nudgeTestTaskPriorityEnum),
  (table) => [
    index("tasks_user_completed_idx").on(table.userId, table.completed),
    index("tasks_user_due_date_idx").on(table.userId, table.dueDate),
  ],
);

export function getTasksSchemaForTarget(target: DbSchemaTarget) {
  if (target === "nudge_test") {
    return {
      tasks: nudgeTestTasks,
      taskPriorityEnum: nudgeTestTaskPriorityEnum,
    };
  }
  return {
    tasks,
    taskPriorityEnum,
  };
}

export type TaskRow = typeof tasks.$inferSelect;
export type NewTaskRow = typeof tasks.$inferInsert;
