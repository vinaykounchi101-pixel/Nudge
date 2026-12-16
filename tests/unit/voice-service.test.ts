import { describe, expect, it, vi } from "vitest";
import { pcm16ToWav } from "@/agent/providers/gemini-voice.adapter";
import { VoiceProviderRegistryFactory } from "@/agent/providers/voice";
import type { VoiceProviderAdapter } from "@/agent/providers/voice.types";
import {
  ForbiddenError,
  ModelUnavailableError,
  ValidationError,
} from "@/lib/errors";
import { AgentSettingsService } from "@/server/services/agent-settings.service";
import { VoiceService } from "@/server/services/voice.service";
import { MAX_VOICE_AUDIO_BYTES } from "@/validation/voice.schema";

function createMockVoiceAdapter(): VoiceProviderAdapter {
  return {
    providerId: "gemini",
    transcribe: vi.fn(async (input) => ({
      transcript: "Kal 5 baje buy milk add kar",
      detectedLanguage:
        input.languageHint === "auto" ? "hinglish" : input.languageHint,
      confidence: "high" as const,
      provider: "gemini",
      modelId: "gemini-3.5-flash-lite",
    })),
    synthesize: vi.fn(async (input) => ({
      audioBase64: Buffer.from("RIFFmock").toString("base64"),
      mimeType: "audio/wav",
      voiceName: "Kore",
      language: input.language,
      provider: "gemini",
      modelId: "gemini-2.5-flash-preview-tts",
    })),
  };
}

describe("VoiceService & VoiceProviderRegistryFactory", () => {
  it("transcribes valid audio when agent is enabled", async () => {
    const adapter = createMockVoiceAdapter();
    const factory = new VoiceProviderRegistryFactory([adapter]);
    const service = new VoiceService({
      assertEnabled: vi.fn(async () => {}),
    });

    const result = await service.transcribe(
      "user-1",
      {
        audioBytes: new Uint8Array([1, 2, 3, 4]),
        mimeType: "audio/webm;codecs=opus",
        languageHint: "auto",
      },
      factory,
    );

    expect(result.transcript).toBe("Kal 5 baje buy milk add kar");
    expect(result.detectedLanguage).toBe("hinglish");
    expect(adapter.transcribe).toHaveBeenCalledTimes(1);
  });

  it("blocks transcription and synthesis when agent is disabled", async () => {
    const adapter = createMockVoiceAdapter();
    const factory = new VoiceProviderRegistryFactory([adapter]);
    const service = new VoiceService({
      assertEnabled: vi.fn(async () => {
        throw new ForbiddenError("AI agent is currently disabled.");
      }),
    });

    await expect(
      service.transcribe(
        "user-1",
        {
          audioBytes: new Uint8Array([1, 2, 3]),
          mimeType: "audio/webm",
          languageHint: "en-IN",
        },
        factory,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      service.synthesize(
        "user-1",
        {
          text: "Task added.",
          language: "en-IN",
          voiceStyle: "indian-neutral",
        },
        factory,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    expect(adapter.transcribe).not.toHaveBeenCalled();
    expect(adapter.synthesize).not.toHaveBeenCalled();
  });

  it("rejects unsupported MIME type, empty audio, and oversized audio", async () => {
    const adapter = createMockVoiceAdapter();
    const factory = new VoiceProviderRegistryFactory([adapter]);
    const service = new VoiceService({
      assertEnabled: vi.fn(async () => {}),
    });

    await expect(
      service.transcribe(
        "user-1",
        { audioBytes: new Uint8Array([1]), mimeType: "application/pdf" },
        factory,
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.transcribe(
        "user-1",
        { audioBytes: new Uint8Array([]), mimeType: "audio/webm" },
        factory,
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.transcribe(
        "user-1",
        {
          audioBytes: new Uint8Array(MAX_VOICE_AUDIO_BYTES + 1),
          mimeType: "audio/webm",
        },
        factory,
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("synthesizes verified text and rejects unsupported providers", async () => {
    const adapter = createMockVoiceAdapter();
    const factory = new VoiceProviderRegistryFactory([adapter]);
    const service = new VoiceService({
      assertEnabled: vi.fn(async () => {}),
    });

    const result = await service.synthesize(
      "user-1",
      { text: "तुमचे काम जोडले आहे.", language: "mr-IN", voiceStyle: "warm" },
      factory,
    );

    expect(result.mimeType).toBe("audio/wav");
    expect(result.voiceName).toBe("Kore");
    expect(() => factory.resolve("unknown-provider")).toThrow(
      ModelUnavailableError,
    );
  });

  it("wraps raw PCM16 bytes in a valid 44-byte RIFF/WAVE header", () => {
    const pcm = new Uint8Array([10, 20, 30, 40]);
    const wav = pcm16ToWav(pcm, 24000, 1);

    expect(wav.byteLength).toBe(48);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(String.fromCharCode(...wav.slice(36, 40))).toBe("data");
    expect(Array.from(wav.slice(44))).toEqual([10, 20, 30, 40]);
  });

  it("defaults voiceAutoSend and voiceTtsEnabled to false in AgentSettingsService", async () => {
    const settingsService = new AgentSettingsService({
      getByUserId: vi.fn(async () => null),
      upsertEnabled: vi.fn(),
    });

    const status = await settingsService.getStatus("user-1");
    expect(status.enabled).toBe(true);
    expect(status.voiceLanguage).toBe("auto");
    expect(status.voiceAutoSend).toBe(false);
    expect(status.voiceTtsEnabled).toBe(false);
    expect(status.voiceStyle).toBe("indian-neutral");
  });
});
