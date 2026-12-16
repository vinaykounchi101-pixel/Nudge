import { eq } from "drizzle-orm";
import { getActiveDb, type DbClient } from "@/lib/db";
import {
  getAgentSchemaForTarget,
  type AgentSettingsRow,
  type DbSchemaTarget,
} from "@/lib/db/schema";

export interface AgentSettingsRepositoryContract {
  getByUserId(userId: string): Promise<AgentSettingsRow | null>;
  upsertEnabled(userId: string, enabled: boolean): Promise<AgentSettingsRow>;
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
    const { db, table } = this.resolveDbAndTable();
    const now = new Date();
    const [row] = await db
      .insert(table)
      .values({
        userId,
        enabled,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: table.userId,
        set: {
          enabled,
          updatedAt: now,
        },
      })
      .returning();

    if (!row) {
      throw new Error("Failed to persist agent settings.");
    }

    return row;
  }
}

export const agentSettingsRepository = new AgentSettingsRepository();
