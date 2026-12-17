import { describe, expect, it, vi } from "vitest";
import {
  buildCanonicalVoiceResponse,
  resolveResponseLanguage,
} from "@/lib/multilingual/canonical-response";
import { recognizeMultilingualInput } from "@/lib/multilingual/recognition";
import { formatTextForSpeech } from "@/lib/multilingual/speech-formatter";
import { VoiceService } from "@/server/services/voice.service";
import type { AgentSettingsService } from "@/server/services/agent-settings.service";

function createMockVoiceDeps() {
  const synthesizeSpy = vi.fn(
    async (input: { text: string; language: string; voiceStyle: string }) => ({
      audioBase64: "UklGRg==",
      mimeType: "audio/wav",
      voiceName: "Kore",
      language: input.language as "en-IN",
      provider: "mock-tts",
      modelId: "mock-tts-model",
    }),
  );

  const settingsService = {
    assertEnabled: vi.fn(async () => undefined),
  } as unknown as Pick<AgentSettingsService, "assertEnabled">;

  const providerFactory = {
    resolve: () => ({
      providerId: "mock-tts",
      transcribe: vi.fn(),
      synthesize: synthesizeSpy,
    }),
  };

  return {
    service: new VoiceService(settingsService),
    synthesizeSpy,
    providerFactory,
  };
}

describe("Stage 7 — Auto Language-Aware Voice & Marathi Remediation", () => {
  it("Auto + Hindi response resolves to hi-IN even when queryLanguage was English", async () => {
    const canonical = buildCanonicalVoiceResponse({
      responseId: "r-hi",
      conversationId: "c-1",
      writtenText: "आज आपका 11 बजे किराना लाने का काम है।",
      explicitLanguage: "auto",
      queryLanguage: "en-IN",
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("hi-IN");
    expect(canonical.spokenText).toContain("ग्यारह बजे");

    const { service, synthesizeSpy, providerFactory } = createMockVoiceDeps();
    const res = await service.synthesize(
      "user-1",
      {
        text: canonical.spokenText,
        language: canonical.resolvedLanguage,
        voiceStyle: "indian-neutral",
      },
      providerFactory,
    );
    expect(res.language).toBe("hi-IN");
    expect(synthesizeSpy).toHaveBeenCalledWith(
      expect.objectContaining({ language: "hi-IN" }),
    );
  });

  it("Auto + Hinglish response resolves to hinglish even when queryLanguage was English", async () => {
    const canonical = buildCanonicalVoiceResponse({
      responseId: "r-hinglish",
      conversationId: "c-1",
      writtenText: "Kal subah 11 baje groceries lana hai.",
      explicitLanguage: "auto",
      queryLanguage: "en-IN",
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("hinglish");
    expect(canonical.spokenText).toContain("gyarah baje");

    const { service, synthesizeSpy, providerFactory } = createMockVoiceDeps();
    await service.synthesize(
      "user-1",
      {
        text: canonical.spokenText,
        language: canonical.resolvedLanguage,
        voiceStyle: "indian-neutral",
      },
      providerFactory,
    );
    expect(synthesizeSpy).toHaveBeenCalledWith(
      expect.objectContaining({ language: "hinglish" }),
    );
  });

  it("Auto + Marathi response resolves to mr-IN with no unintended Hindi fallback", async () => {
    const marathiSentences = [
      "आज माझं आजचं वेळापत्रक काय आहे?",
      "आज रात्री दहा वाजता व्हॅलोरंट खेळायचं आहे.",
      "उद्या सकाळी अकरा वाजता किराणा सामान आणायचं आहे.",
    ];

    for (const sentence of marathiSentences) {
      const recognized = recognizeMultilingualInput(sentence);
      expect(recognized.primaryLanguage).toBe("mr-IN");

      const canonical = buildCanonicalVoiceResponse({
        responseId: "r-mr",
        conversationId: "c-1",
        writtenText: sentence,
        explicitLanguage: "auto",
        queryLanguage: "hi-IN",
        voiceStyle: "indian-neutral",
        voiceAccent: "en-IN",
      });
      expect(canonical.resolvedLanguage).toBe("mr-IN");
      expect(canonical.resolvedLanguage).not.toBe("hi-IN");
    }

    const { service, synthesizeSpy, providerFactory } = createMockVoiceDeps();
    await service.synthesize(
      "user-1",
      {
        text: "आज रात्री 10 वाजता व्हॅलोरंट खेळायचं आहे.",
        language: "auto",
        voiceStyle: "indian-neutral",
      },
      providerFactory,
    );
    expect(synthesizeSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        language: "mr-IN",
        text: "आज रात्री दहा वाजता व्हॅलोरंट खेळायचं आहे.",
      }),
    );
  });

  it("Auto + Minglish response resolves to minglish and preserves Valorant proper noun", async () => {
    const romanizedCases = [
      {
        text: "aaj majha schedule kay aahe",
        expectedLang: "minglish",
      },
      {
        text: "Aaj ratri 10 vajta Valorant khelaycha aahe.",
        expectedLang: "minglish",
      },
      {
        text: "udya sakali akra vajta groceries aanayche aahet",
        expectedLang: "minglish",
      },
    ];

    for (const item of romanizedCases) {
      const canonical = buildCanonicalVoiceResponse({
        responseId: "r-minglish",
        conversationId: "c-1",
        writtenText: item.text,
        explicitLanguage: "auto",
        queryLanguage: "en-IN",
        voiceStyle: "indian-neutral",
        voiceAccent: "en-IN",
      });
      expect(canonical.resolvedLanguage).toBe(item.expectedLang);
    }

    const minglish = formatTextForSpeech(
      "Aaj ratri 10 vajta valo khelaycha aahe.",
      "auto",
    );
    expect(minglish.resolvedLanguage).toBe("minglish");
    expect(minglish.spokenText).toContain("daha vajta");
    expect(minglish.spokenText).toContain("Valorant");
  });

  it("Auto + English response resolves to en-IN even when queryLanguage was Marathi", () => {
    const canonical = buildCanonicalVoiceResponse({
      responseId: "r-en",
      conversationId: "c-1",
      writtenText: "You have 2 pending tasks today at 5 PM.",
      explicitLanguage: "auto",
      queryLanguage: "mr-IN",
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("en-IN");
    expect(canonical.spokenText).toContain("two pending tasks");
    expect(canonical.spokenText).toContain("five PM");
  });

  it("Explicit Hindi and Explicit Marathi selections override response detection", () => {
    expect(
      resolveResponseLanguage({
        explicitLanguage: "hi-IN",
        queryLanguage: "en-IN",
        writtenText: "You have 2 pending tasks today.",
      }),
    ).toBe("hi-IN");

    expect(
      resolveResponseLanguage({
        explicitLanguage: "mr-IN",
        queryLanguage: "hi-IN",
        writtenText: "Kal subah 11 baje groceries lana hai.",
      }),
    ).toBe("mr-IN");
  });
});
