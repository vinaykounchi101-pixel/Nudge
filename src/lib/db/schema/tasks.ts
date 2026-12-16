import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { DEFAULT_LOCAL_USER_ID } from "@/lib/constants";
import { nudgeTestTaskPriorityEnum, nudgeTestTasks } from "./nudge-test";

export type DbSchemaTarget = "public" | "nudge_test";

const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"] as const;

export const taskPriorityEnum = pgEnum("task_priority", PRIORITY_VALUES);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    completed: boolean("completed").notNull().default(false),
    dueDate: timestamp("due_date", { withTimezone: true, mode: "date" }),
    priority: taskPriorityEnum("priority").notNull().default("MEDIUM"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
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
