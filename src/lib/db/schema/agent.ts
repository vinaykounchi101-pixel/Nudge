import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { DEFAULT_LOCAL_USER_ID } from "@/lib/constants";
import {
  nudgeTestAgentSettings,
  nudgeTestConversations,
  nudgeTestMessageRoleEnum,
  nudgeTestMessages,
  nudgeTestPendingActions,
  nudgeTestPendingActionStatusEnum,
  nudgeTestToolCallLogs,
} from "./nudge-test";
import type { DbSchemaTarget } from "./tasks";

const MESSAGE_ROLES = ["user", "assistant"] as const;
const PENDING_ACTION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "EXPIRED",
] as const;

export const messageRoleEnum = pgEnum("message_role", MESSAGE_ROLES);

export const pendingActionStatusEnum = pgEnum(
  "pending_action_status",
  PENDING_ACTION_STATUSES,
);

export const agentSettings = pgTable("agent_settings", {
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

export const conversations = pgTable(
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

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRoleEnum("role").notNull(),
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

export const pendingActions = pgTable(
  "pending_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().default(DEFAULT_LOCAL_USER_ID),
    conversationId: uuid("conversation_id"),
    actionType: text("action_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: pendingActionStatusEnum("status").notNull().default("PENDING"),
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

export const toolCallLogs = pgTable(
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

export function getAgentSchemaForTarget(target: DbSchemaTarget) {
  if (target === "nudge_test") {
    return {
      agentSettings: nudgeTestAgentSettings,
      conversations: nudgeTestConversations,
      messages: nudgeTestMessages,
      pendingActions: nudgeTestPendingActions,
      toolCallLogs: nudgeTestToolCallLogs,
      messageRoleEnum: nudgeTestMessageRoleEnum,
      pendingActionStatusEnum: nudgeTestPendingActionStatusEnum,
    };
  }
  return {
    agentSettings,
    conversations,
    messages,
    pendingActions,
    toolCallLogs,
    messageRoleEnum,
    pendingActionStatusEnum,
  };
}

export type AgentSettingsRow = typeof agentSettings.$inferSelect;
export type ConversationRow = typeof conversations.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type PendingActionRow = typeof pendingActions.$inferSelect;
export type ToolCallLogRow = typeof toolCallLogs.$inferSelect;
