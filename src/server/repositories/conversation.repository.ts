import { and, asc, desc, eq } from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getAgentSchemaForTarget,
  type ConversationRow,
  type DbSchemaTarget,
  type MessageRow,
} from "@/lib/db/schema";

export interface ConversationRepositoryContract {
  create(userId: string, title?: string | null): Promise<ConversationRow>;
  listByUser(userId: string): Promise<ConversationRow[]>;
  findById(userId: string, id: string): Promise<ConversationRow | null>;
  updateTitle(
    userId: string,
    id: string,
    title: string,
  ): Promise<ConversationRow | null>;
  touchUpdatedAt(userId: string, id: string): Promise<void>;
  delete(userId: string, id: string): Promise<boolean>;
  addMessage(
    conversationId: string,
    role: "user" | "assistant",
    parts: unknown[],
  ): Promise<MessageRow>;
  listMessages(conversationId: string, limit?: number): Promise<MessageRow[]>;
}

export class ConversationRepository implements ConversationRepositoryContract {
  private readonly injectedDb?: DbClient;
  private readonly injectedTarget?: DbSchemaTarget;

  constructor(options?: { db?: DbClient; target?: DbSchemaTarget }) {
    this.injectedDb = options?.db;
    this.injectedTarget = options?.target;
  }

  private resolveDbAndTables() {
    if (this.injectedDb) {
      const target = this.injectedTarget ?? "public";
      const schema = getAgentSchemaForTarget(target);
      return {
        db: this.injectedDb,
        conversations: schema.conversations,
        messages: schema.messages,
      };
    }

    const { db, target } = getActiveDb();
    const schema = getAgentSchemaForTarget(target);
    return {
      db,
      conversations: schema.conversations,
      messages: schema.messages,
    };
  }

  async create(
    userId: string,
    title?: string | null,
  ): Promise<ConversationRow> {
    const { db, conversations } = this.resolveDbAndTables();
    const [created] = await db
      .insert(conversations)
      .values({
        userId,
        title: title ?? null,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to create conversation.");
    }
    return created;
  }

  async listByUser(userId: string): Promise<ConversationRow[]> {
    const { db, conversations } = this.resolveDbAndTables();
    return db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt), desc(conversations.createdAt));
  }

  async findById(userId: string, id: string): Promise<ConversationRow | null> {
    const { db, conversations } = this.resolveDbAndTables();
    const [found] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .limit(1);

    return found ?? null;
  }

  async updateTitle(
    userId: string,
    id: string,
    title: string,
  ): Promise<ConversationRow | null> {
    const { db, conversations } = this.resolveDbAndTables();
    const [updated] = await db
      .update(conversations)
      .set({
        title,
        updatedAt: new Date(),
      })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .returning();

    return updated ?? null;
  }

  async touchUpdatedAt(userId: string, id: string): Promise<void> {
    const { db, conversations } = this.resolveDbAndTables();
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { db, conversations } = this.resolveDbAndTables();
    const deleted = await db
      .delete(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .returning({ id: conversations.id });

    return deleted.length > 0;
  }

  async addMessage(
    conversationId: string,
    role: "user" | "assistant",
    parts: unknown[],
  ): Promise<MessageRow> {
    const { db, messages } = this.resolveDbAndTables();
    const [created] = await db
      .insert(messages)
      .values({
        conversationId,
        role,
        parts,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to persist message.");
    }
    return created;
  }

  async listMessages(
    conversationId: string,
    limit?: number,
  ): Promise<MessageRow[]> {
    const { db, messages } = this.resolveDbAndTables();

    if (limit !== undefined && limit > 0) {
      const latestDesc = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(desc(messages.createdAt), desc(messages.id))
        .limit(limit);

      return latestDesc.reverse();
    }

    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt), asc(messages.id));
  }
}

export const conversationRepository = new ConversationRepository();
