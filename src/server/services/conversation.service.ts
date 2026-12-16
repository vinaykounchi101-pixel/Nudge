import type { ConversationRow, MessageRow } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/errors";
import {
  conversationRepository,
  type ConversationRepositoryContract,
} from "@/server/repositories/conversation.repository";

function deriveConversationTitle(seedText?: string): string {
  if (!seedText) {
    return "New Conversation";
  }
  const normalized = seedText.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "New Conversation";
  }
  return normalized.length > 80 ? `${normalized.slice(0, 77)}...` : normalized;
}

export class ConversationService {
  constructor(
    private readonly repo: ConversationRepositoryContract = conversationRepository,
  ) {}

  async create(userId: string, title?: string): Promise<ConversationRow> {
    return this.repo.create(userId, title ?? null);
  }

  async list(userId: string): Promise<ConversationRow[]> {
    return this.repo.listByUser(userId);
  }

  async getById(userId: string, id: string): Promise<ConversationRow> {
    const conversation = await this.repo.findById(userId, id);
    if (!conversation) {
      throw new NotFoundError("Conversation not found.");
    }
    return conversation;
  }

  async getWithMessages(
    userId: string,
    id: string,
    messageLimit?: number,
  ): Promise<{ conversation: ConversationRow; messages: MessageRow[] }> {
    const conversation = await this.getById(userId, id);
    const messages = await this.repo.listMessages(
      conversation.id,
      messageLimit,
    );
    return { conversation, messages };
  }

  async getOrCreateForChat(
    userId: string,
    conversationId?: string,
    seedMessageText?: string,
  ): Promise<ConversationRow> {
    if (conversationId) {
      return this.getById(userId, conversationId);
    }
    return this.repo.create(userId, deriveConversationTitle(seedMessageText));
  }

  async updateTitle(
    userId: string,
    id: string,
    title: string,
  ): Promise<ConversationRow> {
    const updated = await this.repo.updateTitle(userId, id, title);
    if (!updated) {
      throw new NotFoundError("Conversation not found.");
    }
    return updated;
  }

  async delete(userId: string, id: string): Promise<void> {
    const deleted = await this.repo.delete(userId, id);
    if (!deleted) {
      throw new NotFoundError("Conversation not found.");
    }
  }

  async appendMessage(
    userId: string,
    conversationId: string,
    role: "user" | "assistant",
    parts: unknown[],
  ): Promise<MessageRow> {
    await this.getById(userId, conversationId);
    const message = await this.repo.addMessage(conversationId, role, parts);
    await this.repo.touchUpdatedAt(userId, conversationId);
    return message;
  }
}

export const conversationService = new ConversationService();
