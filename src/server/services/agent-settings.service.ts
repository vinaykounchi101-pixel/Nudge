import { ForbiddenError } from "@/lib/errors";
import {
  agentSettingsRepository,
  type AgentSettingsRepositoryContract,
  type UpsertAgentSettingsInput,
} from "@/server/repositories/agent-settings.repository";
import {
  VOICE_LANGUAGES,
  VOICE_STYLES,
  type VoiceLanguage,
  type VoiceStyle,
} from "@/validation/voice.schema";

export interface AgentStatusDto {
  enabled: boolean;
  voiceLanguage: VoiceLanguage;
  voiceAutoSend: boolean;
  voiceTtsEnabled: boolean;
  voiceStyle: VoiceStyle;
  updatedAt: Date | null;
}

function normalizeVoiceLanguage(value: string | undefined): VoiceLanguage {
  return (VOICE_LANGUAGES as readonly string[]).includes(value ?? "")
    ? (value as VoiceLanguage)
    : "auto";
}

function normalizeVoiceStyle(value: string | undefined): VoiceStyle {
  return (VOICE_STYLES as readonly string[]).includes(value ?? "")
    ? (value as VoiceStyle)
    : "indian-neutral";
}

export class AgentSettingsService {
  constructor(
    private readonly repo: AgentSettingsRepositoryContract = agentSettingsRepository,
  ) {}

  async getStatus(userId: string): Promise<AgentStatusDto> {
    const row = await this.repo.getByUserId(userId);
    if (!row) {
      return {
        enabled: true,
        voiceLanguage: "auto",
        voiceAutoSend: false,
        voiceTtsEnabled: false,
        voiceStyle: "indian-neutral",
        updatedAt: null,
      };
    }
    return {
      enabled: row.enabled,
      voiceLanguage: normalizeVoiceLanguage(row.voiceLanguage),
      voiceAutoSend: row.voiceAutoSend ?? false,
      voiceTtsEnabled: row.voiceTtsEnabled ?? false,
      voiceStyle: normalizeVoiceStyle(row.voiceStyle),
      updatedAt: row.updatedAt,
    };
  }

  async setEnabled(userId: string, enabled: boolean): Promise<AgentStatusDto> {
    return this.updateSettings(userId, { enabled });
  }

  async updateSettings(
    userId: string,
    input: UpsertAgentSettingsInput,
  ): Promise<AgentStatusDto> {
    const row = this.repo.upsertSettings
      ? await this.repo.upsertSettings(userId, input)
      : await this.repo.upsertEnabled(userId, input.enabled ?? true);

    return {
      enabled: row.enabled,
      voiceLanguage: normalizeVoiceLanguage(row.voiceLanguage),
      voiceAutoSend: row.voiceAutoSend ?? false,
      voiceTtsEnabled: row.voiceTtsEnabled ?? false,
      voiceStyle: normalizeVoiceStyle(row.voiceStyle),
      updatedAt: row.updatedAt,
    };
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
