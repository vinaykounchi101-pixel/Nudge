import { eq } from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getAgentSchemaForTarget,
  type AgentSettingsRow,
  type DbSchemaTarget,
} from "@/lib/db/schema";

export interface UpsertAgentSettingsInput {
  enabled?: boolean;
  voiceLanguage?: string;
  voiceAutoSend?: boolean;
  voiceTtsEnabled?: boolean;
  voiceStyle?: string;
}

export interface AgentSettingsRepositoryContract {
  getByUserId(userId: string): Promise<AgentSettingsRow | null>;
  upsertEnabled(userId: string, enabled: boolean): Promise<AgentSettingsRow>;
  upsertSettings?(
    userId: string,
    input: UpsertAgentSettingsInput,
  ): Promise<AgentSettingsRow>;
}

export class AgentSettingsRepository implements AgentSettingsRepositoryContract {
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
        table: getAgentSchemaForTarget(target).agentSettings,
      };
    }

    const { db, target } = getActiveDb();
    return {
      db,
      table: getAgentSchemaForTarget(target).agentSettings,
    };
  }

  async getByUserId(userId: string): Promise<AgentSettingsRow | null> {
    const { db, table } = this.resolveDbAndTable();
    const [row] = await db
      .select()
      .from(table)
      .where(eq(table.userId, userId))
      .limit(1);

    return row ?? null;
  }

  async upsertEnabled(
    userId: string,
    enabled: boolean,
  ): Promise<AgentSettingsRow> {
    return this.upsertSettings(userId, { enabled });
  }

  async upsertSettings(
    userId: string,
    input: UpsertAgentSettingsInput,
  ): Promise<AgentSettingsRow> {
    const { db, table } = this.resolveDbAndTable();
    const now = new Date();
    const updateSet: Record<string, unknown> = { updatedAt: now };
    if (input.enabled !== undefined) updateSet.enabled = input.enabled;
    if (input.voiceLanguage !== undefined)
      updateSet.voiceLanguage = input.voiceLanguage;
    if (input.voiceAutoSend !== undefined)
      updateSet.voiceAutoSend = input.voiceAutoSend;
    if (input.voiceTtsEnabled !== undefined)
      updateSet.voiceTtsEnabled = input.voiceTtsEnabled;
    if (input.voiceStyle !== undefined) updateSet.voiceStyle = input.voiceStyle;

    const [row] = await db
      .insert(table)
      .values({
        userId,
        enabled: input.enabled ?? true,
        voiceLanguage: input.voiceLanguage ?? "auto",
        voiceAutoSend: input.voiceAutoSend ?? false,
        voiceTtsEnabled: input.voiceTtsEnabled ?? false,
        voiceStyle: input.voiceStyle ?? "indian-neutral",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: table.userId,
        set: updateSet,
      })
      .returning();

    if (!row) {
      throw new Error("Failed to persist agent settings.");
    }

    return row;
  }
}

export const agentSettingsRepository = new AgentSettingsRepository();
