import {
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { DEFAULT_LOCAL_USER_ID } from "@/lib/constants";

const nudgeTestSchema = pgSchema("nudge_test");

export const nudgeTestTaskPriorityEnum = nudgeTestSchema.enum("task_priority", [
  "LOW",
  "MEDIUM",
  "HIGH",
]);

export const nudgeTestMessageRoleEnum = nudgeTestSchema.enum("message_role", [
  "user",
  "assistant",
]);

export const nudgeTestPendingActionStatusEnum = nudgeTestSchema.enum(
  "pending_action_status",
  ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"],
);

export const nudgeTestTasks = nudgeTestSchema.table(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    completed: boolean("completed").notNull().default(false),
    dueDate: timestamp("due_date", { withTimezone: true, mode: "date" }),
    priority: nudgeTestTaskPriorityEnum("priority").notNull().default("MEDIUM"),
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

export const nudgeTestAgentSettings = nudgeTestSchema.table("agent_settings", {
  userId: text("user_id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  voiceLanguage: text("voice_language").notNull().default("auto"),
  voiceAutoSend: boolean("voice_auto_send").notNull().default(false),
  voiceTtsEnabled: boolean("voice_tts_enabled").notNull().default(false),
  voiceStyle: text("voice_style").notNull().default("indian-neutral"),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const nudgeTestConversations = nudgeTestSchema.table(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    title: varchar("title", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("conversations_user_updated_idx").on(table.userId, table.updatedAt),
  ],
);

export const nudgeTestMessages = nudgeTestSchema.table(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => nudgeTestConversations.id, { onDelete: "cascade" }),
    role: nudgeTestMessageRoleEnum("role").notNull(),
    parts: jsonb("parts").$type<unknown[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("messages_conversation_created_idx").on(
      table.conversationId,
      table.createdAt,
    ),
  ],
);

export const nudgeTestPendingActions = nudgeTestSchema.table(
  "pending_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    conversationId: uuid("conversation_id"),
    actionType: text("action_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: nudgeTestPendingActionStatusEnum("status")
      .notNull()
      .default("PENDING"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    index("pending_actions_user_status_idx").on(table.userId, table.status),
  ],
);

export const nudgeTestToolCallLogs = nudgeTestSchema.table(
  "tool_call_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    conversationId: uuid("conversation_id"),
    messageId: uuid("message_id"),
    stepIndex: integer("step_index").notNull(),
    toolName: text("tool_name").notNull(),
    arguments: jsonb("arguments").$type<Record<string, unknown>>().notNull(),
    result: jsonb("result").$type<Record<string, unknown>>().notNull(),
    status: text("status").notNull(),
    durationMs: integer("duration_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("tool_call_logs_conversation_created_idx").on(
      table.conversationId,
      table.createdAt,
    ),
  ],
);
