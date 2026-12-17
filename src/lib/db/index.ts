import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";
import type { DbSchemaTarget } from "./schema";

export type DatabaseClient = ReturnType<typeof drizzle<typeof schema>>;
export type TestDatabaseClient = ReturnType<
  typeof drizzle<{
    tasks: typeof schema.nudgeTestTasks;
    taskPriorityEnum: typeof schema.nudgeTestTaskPriorityEnum;
    agentSettings: typeof schema.nudgeTestAgentSettings;
    conversations: typeof schema.nudgeTestConversations;
    messages: typeof schema.nudgeTestMessages;
    pendingActions: typeof schema.nudgeTestPendingActions;
    toolCallLogs: typeof schema.nudgeTestToolCallLogs;
    messageRoleEnum: typeof schema.nudgeTestMessageRoleEnum;
    pendingActionStatusEnum: typeof schema.nudgeTestPendingActionStatusEnum;
  }>
>;

export type DbClient = DatabaseClient | TestDatabaseClient;

let cachedPublicClient: DatabaseClient | null = null;
let cachedPublicSql: ReturnType<typeof postgres> | null = null;
let cachedTestClient: TestDatabaseClient | null = null;
let cachedTestSql: ReturnType<typeof postgres> | null = null;

function isLocalDatabaseUrl(url: string): boolean {
  return (
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("::1")
  );
}

/**
 * Creates a postgres-js connection configured for Supabase transaction pooling
 * (port 6543, `prepare: false`) and TLS (`ssl: "require"`) for non-local hosts.
 * Schema isolation is enforced via explicit Drizzle schema qualification
 * (`public` vs `nudge_test`), so pooled transactions never depend on session state.
 */
export function createPostgresClient(url: string): ReturnType<typeof postgres> {
  return postgres(url, {
    prepare: false,
    ssl: isLocalDatabaseUrl(url) ? undefined : "require",
  });
}

export function getActiveDbSchemaTarget(): DbSchemaTarget {
  const env = getServerEnv();
  if (env.NUDGE_DB_TARGET === "nudge_test" || env.NODE_ENV === "test") {
    return "nudge_test";
  }
  return "public";
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getServerEnv().DATABASE_URL);
}

export function isTestDatabaseConfigured(): boolean {
  return Boolean(getServerEnv().DATABASE_URL_TEST);
}

export function getDb(): DatabaseClient {
  if (cachedPublicClient) {
    return cachedPublicClient;
  }

  const { DATABASE_URL } = getServerEnv();
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  cachedPublicSql = createPostgresClient(DATABASE_URL);
  cachedPublicClient = drizzle(cachedPublicSql, { schema });
  return cachedPublicClient;
}

/**
 * Creates an isolated Drizzle client bound to `DATABASE_URL_TEST` and
 * explicitly qualified to the `nudge_test` PostgreSQL schema.
 */
export function createTestDbClient(): {
  db: TestDatabaseClient;
  sql: ReturnType<typeof postgres>;
} {
  const { DATABASE_URL_TEST } = getServerEnv();
  if (!DATABASE_URL_TEST) {
    throw new Error(
      "DATABASE_URL_TEST is not configured. Set a test database URL targeting nudge_test.",
    );
  }

  const sql = createPostgresClient(DATABASE_URL_TEST);
  const testSchema = {
    tasks: schema.nudgeTestTasks,
    taskPriorityEnum: schema.nudgeTestTaskPriorityEnum,
    agentSettings: schema.nudgeTestAgentSettings,
    conversations: schema.nudgeTestConversations,
    messages: schema.nudgeTestMessages,
    pendingActions: schema.nudgeTestPendingActions,
    toolCallLogs: schema.nudgeTestToolCallLogs,
    messageRoleEnum: schema.nudgeTestMessageRoleEnum,
    pendingActionStatusEnum: schema.nudgeTestPendingActionStatusEnum,
  };
  const db = drizzle(sql, { schema: testSchema });
  return { db, sql };
}

/**
 * Returns the active Drizzle client for the current runtime environment:
 * `nudge_test` when `NODE_ENV === "test"`, otherwise `public`.
 */
export function getActiveDb(): { db: DbClient; target: DbSchemaTarget } {
  const target = getActiveDbSchemaTarget();
  if (target === "nudge_test") {
    if (!cachedTestClient) {
      const created = createTestDbClient();
      cachedTestClient = created.db;
      cachedTestSql = created.sql;
    }
    return { db: cachedTestClient, target };
  }

  return { db: getDb(), target };
}

/**
 * Closes any cached test SQL connection (useful for clean test teardown).
 */
export async function closeTestDb(): Promise<void> {
  if (cachedTestSql) {
    await cachedTestSql.end();
    cachedTestSql = null;
    cachedTestClient = null;
  }
}

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false };
  }

  try {
    if (!cachedPublicSql) {
      getDb();
    }
    if (!cachedPublicSql) {
      return { configured: true, connected: false };
    }
    await cachedPublicSql`SELECT 1`;
    return { configured: true, connected: true };
  } catch {
    return { configured: true, connected: false };
  }
}
