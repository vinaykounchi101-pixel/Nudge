import { and, asc, eq } from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getAgentSchemaForTarget,
  type DbSchemaTarget,
  type ToolCallLogRow,
} from "@/lib/db/schema";

export interface CreateToolCallLogInput {
  userId: string;
  conversationId?: string | null;
  messageId?: string | null;
  stepIndex: number;
  toolName: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  status: "success" | "error";
  durationMs: number;
}

export interface ToolCallLogRepositoryContract {
  createMany(entries: CreateToolCallLogInput[]): Promise<ToolCallLogRow[]>;
  listByConversation(
    userId: string,
    conversationId: string,
    limit?: number,
  ): Promise<ToolCallLogRow[]>;
}

export class ToolCallLogRepository implements ToolCallLogRepositoryContract {
  private readonly injectedDb?: DbClient;
  private readonly injectedTarget?: DbSchemaTarget;

  constructor(options?: { db?: DbClient; target?: DbSchemaTarget }) {
    this.injectedDb = options?.db;
    this.injectedTarget = options?.target;
  }

  private resolveDbAndTable() {
    if (this.injectedDb) {
      const target = this.injectedTarget ?? "public";
      return {
        db: this.injectedDb,
        table: getAgentSchemaForTarget(target).toolCallLogs,
      };
    }

    const { db, target } = getActiveDb();
    return {
      db,
      table: getAgentSchemaForTarget(target).toolCallLogs,
    };
  }

  async createMany(
    entries: CreateToolCallLogInput[],
  ): Promise<ToolCallLogRow[]> {
    if (entries.length === 0) {
      return [];
    }

    const { db, table } = this.resolveDbAndTable();
    return db
      .insert(table)
      .values(
        entries.map((entry) => ({
          userId: entry.userId,
          conversationId: entry.conversationId ?? null,
          messageId: entry.messageId ?? null,
          stepIndex: entry.stepIndex,
          toolName: entry.toolName,
          arguments: entry.arguments,
          result: entry.result,
          status: entry.status,
          durationMs: entry.durationMs,
        })),
      )
      .returning();
  }

  async listByConversation(
    userId: string,
    conversationId: string,
    limit = 100,
  ): Promise<ToolCallLogRow[]> {
    const { db, table } = this.resolveDbAndTable();
    return db
      .select()
      .from(table)
      .where(
        and(eq(table.userId, userId), eq(table.conversationId, conversationId)),
      )
      .orderBy(asc(table.createdAt), asc(table.stepIndex))
      .limit(limit);
  }
}

export const toolCallLogRepository = new ToolCallLogRepository();
