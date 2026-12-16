import { and, desc, eq } from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getAgentSchemaForTarget,
  type DbSchemaTarget,
  type PendingActionRow,
} from "@/lib/db/schema";

export type PendingActionStatus =
  "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

export interface CreatePendingActionInput {
  userId: string;
  conversationId?: string | null;
  actionType: string;
  payload: Record<string, unknown>;
  expiresAt: Date;
}

export interface ConfirmationRepositoryContract {
  create(input: CreatePendingActionInput): Promise<PendingActionRow>;
  findById(userId: string, id: string): Promise<PendingActionRow | null>;
  listPendingForConversation(
    userId: string,
    conversationId: string,
  ): Promise<PendingActionRow[]>;
  listForConversation(
    userId: string,
    conversationId: string,
  ): Promise<PendingActionRow[]>;
  transitionFromPending(
    userId: string,
    id: string,
    nextStatus: Exclude<PendingActionStatus, "PENDING">,
  ): Promise<PendingActionRow | null>;
}

export class ConfirmationRepository implements ConfirmationRepositoryContract {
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
        table: getAgentSchemaForTarget(target).pendingActions,
      };
    }

    const { db, target } = getActiveDb();
    return {
      db,
      table: getAgentSchemaForTarget(target).pendingActions,
    };
  }

  async create(input: CreatePendingActionInput): Promise<PendingActionRow> {
    const { db, table } = this.resolveDbAndTable();
    const [created] = await db
      .insert(table)
      .values({
        userId: input.userId,
        conversationId: input.conversationId ?? null,
        actionType: input.actionType,
        payload: input.payload,
        status: "PENDING",
        expiresAt: input.expiresAt,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to create pending confirmation.");
    }
    return created;
  }

  async findById(userId: string, id: string): Promise<PendingActionRow | null> {
    const { db, table } = this.resolveDbAndTable();
    const [found] = await db
      .select()
      .from(table)
      .where(and(eq(table.id, id), eq(table.userId, userId)))
      .limit(1);

    return found ?? null;
  }

  async listPendingForConversation(
    userId: string,
    conversationId: string,
  ): Promise<PendingActionRow[]> {
    const { db, table } = this.resolveDbAndTable();
    return db
      .select()
      .from(table)
      .where(
        and(
          eq(table.userId, userId),
          eq(table.conversationId, conversationId),
          eq(table.status, "PENDING"),
        ),
      )
      .orderBy(desc(table.createdAt));
  }

  async listForConversation(
    userId: string,
    conversationId: string,
  ): Promise<PendingActionRow[]> {
    const { db, table } = this.resolveDbAndTable();
    return db
      .select()
      .from(table)
      .where(
        and(eq(table.userId, userId), eq(table.conversationId, conversationId)),
      )
      .orderBy(desc(table.createdAt));
  }

  async transitionFromPending(
    userId: string,
    id: string,
    nextStatus: Exclude<PendingActionStatus, "PENDING">,
  ): Promise<PendingActionRow | null> {
    const { db, table } = this.resolveDbAndTable();
    const [updated] = await db
      .update(table)
      .set({
        status: nextStatus,
        resolvedAt: new Date(),
      })
      .where(
        and(
          eq(table.id, id),
          eq(table.userId, userId),
          eq(table.status, "PENDING"),
        ),
      )
      .returning();

    return updated ?? null;
  }
}

export const confirmationRepository = new ConfirmationRepository();
