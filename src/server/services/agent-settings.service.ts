import { ForbiddenError } from "@/lib/errors";
import {
  agentSettingsRepository,
  type AgentSettingsRepositoryContract,
} from "@/server/repositories/agent-settings.repository";

export interface AgentStatusDto {
  enabled: boolean;
  updatedAt: Date | null;
}

export class AgentSettingsService {
  constructor(
    private readonly repo: AgentSettingsRepositoryContract = agentSettingsRepository,
  ) {}

  async getStatus(userId: string): Promise<AgentStatusDto> {
    const row = await this.repo.getByUserId(userId);
    if (!row) {
      return { enabled: true, updatedAt: null };
    }
    return { enabled: row.enabled, updatedAt: row.updatedAt };
  }

  async setEnabled(userId: string, enabled: boolean): Promise<AgentStatusDto> {
    const row = await this.repo.upsertEnabled(userId, enabled);
    return { enabled: row.enabled, updatedAt: row.updatedAt };
  }

  async assertEnabled(userId: string): Promise<void> {
    const status = await this.getStatus(userId);
    if (!status.enabled) {
      throw new ForbiddenError(
        "AI agent is currently disabled. Enable the agent to use chat and AI tools.",
      );
    }
  }
}

export const agentSettingsService = new AgentSettingsService();
