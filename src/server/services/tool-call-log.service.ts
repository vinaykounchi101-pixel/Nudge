import type { ToolCallLogRow } from "@/lib/db/schema";
import {
  toolCallLogRepository,
  type CreateToolCallLogInput,
  type ToolCallLogRepositoryContract,
} from "@/server/repositories/tool-call-log.repository";
import {
  conversationService,
  type ConversationService,
} from "./conversation.service";

export class ToolCallLogService {
  constructor(
    private readonly repo: ToolCallLogRepositoryContract = toolCallLogRepository,
    private readonly conversations: ConversationService = conversationService,
  ) {}

  async recordBatch(
    entries: CreateToolCallLogInput[],
  ): Promise<ToolCallLogRow[]> {
    return this.repo.createMany(entries);
  }

  async listForConversation(
    userId: string,
    conversationId: string,
    limit = 100,
  ): Promise<ToolCallLogRow[]> {
    await this.conversations.getById(userId, conversationId);
    return this.repo.listByConversation(userId, conversationId, limit);
  }
}

export const toolCallLogService = new ToolCallLogService();
