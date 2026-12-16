import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VoiceProviderRegistryFactory } from "@/agent/providers/voice";
import type { VoiceProviderAdapter } from "@/agent/providers/voice.types";
import { closeTestDb, createTestDbClient } from "@/lib/db";
import { nudgeTestAgentSettings, nudgeTestTasks } from "@/lib/db/schema";
import { ForbiddenError } from "@/lib/errors";
import { AgentSettingsRepository } from "@/server/repositories/agent-settings.repository";
import { TaskRepository } from "@/server/repositories/task.repository";
import { AgentSettingsService } from "@/server/services/agent-settings.service";
import { TaskService } from "@/server/services/task.service";
import { VoiceService } from "@/server/services/voice.service";
import { eq } from "drizzle-orm";

describe("Phase 3 Voice & Settings PostgreSQL Integration (nudge_test)", () => {
  const userId = "phase3-voice-test-user";
  const { db, sql: testSql } = createTestDbClient();
  const settingsRepo = new AgentSettingsRepository({
    db,
    target: "nudge_test",
  });
  const settingsService = new AgentSettingsService(settingsRepo);
  const taskService = new TaskService(
    new TaskRepository({ db, target: "nudge_test" }),
  );
  const voiceService = new VoiceService(settingsService);

  const mockAdapter: VoiceProviderAdapter = {
    providerId: "gemini",
    transcribe: async () => ({
      transcript: "उद्या सकाळी ९ वाजता मीटिंग टाक",
      detectedLanguage: "mr-IN",
      confidence: "high",
      provider: "gemini",
      modelId: "gemini-3.5-flash-lite",
    }),
    synthesize: async () => ({
      audioBase64: Buffer.from("RIFFmock").toString("base64"),
      mimeType: "audio/wav",
      voiceName: "Kore",
      language: "mr-IN",
      provider: "gemini",
      modelId: "gemini-2.5-flash-preview-tts",
    }),
  };
  const factory = new VoiceProviderRegistryFactory([mockAdapter]);

  beforeAll(async () => {
    await db
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, userId));
    await db.delete(nudgeTestTasks).where(eq(nudgeTestTasks.userId, userId));
  });

  afterAll(async () => {
    await db
      .delete(nudgeTestAgentSettings)
      .where(eq(nudgeTestAgentSettings.userId, userId));
    await db.delete(nudgeTestTasks).where(eq(nudgeTestTasks.userId, userId));
    await closeTestDb();
    await testSql.end();
  });

  it("persists multilingual voice preferences in nudge_test.agent_settings", async () => {
    const updated = await settingsService.updateSettings(userId, {
      enabled: true,
      voiceLanguage: "mr-IN",
      voiceAutoSend: false,
      voiceTtsEnabled: true,
      voiceStyle: "warm",
    });

    expect(updated.voiceLanguage).toBe("mr-IN");
    expect(updated.voiceAutoSend).toBe(false);
    expect(updated.voiceTtsEnabled).toBe(true);
    expect(updated.voiceStyle).toBe("warm");

    const loaded = await settingsService.getStatus(userId);
    expect(loaded.voiceLanguage).toBe("mr-IN");
    expect(loaded.voiceTtsEnabled).toBe(true);
  });

  it("blocks voice endpoints when disabled in DB while Classic tasks keep working", async () => {
    await settingsService.updateSettings(userId, { enabled: false });

    await expect(
      voiceService.transcribe(
        userId,
        {
          audioBytes: new Uint8Array([1, 2, 3]),
          mimeType: "audio/webm",
          languageHint: "mr-IN",
        },
        factory,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const task = await taskService.create(userId, {
      title: "Classic task while voice disabled",
      priority: "HIGH",
    });
    expect(task.title).toBe("Classic task while voice disabled");
    await taskService.delete(userId, task.id);

    await settingsService.updateSettings(userId, { enabled: true });
  });
});
