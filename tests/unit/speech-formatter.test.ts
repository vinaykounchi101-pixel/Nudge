import { describe, expect, it } from "vitest";
import {
  formatTextForSpeech,
  localizeClockTime,
  localizeNumber,
  stripUnnecessaryMetadataForSpeech,
} from "@/agent/multilingual/speech-formatter";
import { buildSystemPrompt } from "@/agent/prompts";
import { recognizeMultilingualInput } from "@/agent/multilingual/recognition";

describe("Speech Formatting & Number Localization", () => {
  it("localizes Marathi and Minglish numbers and times naturally", () => {
    const mr = formatTextForSpeech("aaj ratri 10 vajta valo khelaychi aahe", "mr-IN");
    expect(mr.spokenText).toContain("दहा वाजता");
    expect(mr.spokenText).toContain("Valorant");

    const minglish = formatTextForSpeech(
      "aaj ratri 10pm valo khelaycha aahe",
      "minglish",
    );
    expect(minglish.spokenText).toContain("daha vajta");
    expect(minglish.spokenText).toContain("Valorant");
  });

  it("localizes Hindi and Hinglish numbers and times naturally", () => {
    const hi = formatTextForSpeech("kal subah 11 baje groceries lana hai", "hi-IN");
    expect(hi.spokenText).toContain("ग्यारह बजे");

    const hinglish = formatTextForSpeech(
      "kal subah 11am groceries lana hai",
      "hinglish",
    );
    expect(hinglish.spokenText).toContain("gyarah baje");
  });

  it("localizes English times, quantities, and currency", () => {
    const en = formatTextForSpeech(
      "Buy milk at 5 PM and pay 1,500 rupees for 25 tasks",
      "en-IN",
    );
    expect(en.spokenText).toContain("five PM");
    expect(en.spokenText).toContain("one thousand five hundred rupees");
    expect(en.spokenText).toContain("twenty-five tasks");
    expect(localizeClockTime(11, 30, "am", "en-IN")).toBe("eleven thirty AM");
    expect(localizeNumber(25, "hi-IN")).toBe("पच्चीस");
  });

  it("strips task IDs, UUIDs, markdown, and status labels from spoken text", () => {
    const raw =
      "- **Buy milk** [pending] (ID: 550e8400-e29b-41d4-a716-446655440000) status: pending\n```json\n{\"ok\":true}\n```";
    const cleaned = stripUnnecessaryMetadataForSpeech(raw);
    expect(cleaned).not.toContain("550e8400");
    expect(cleaned).not.toContain("pending");
    expect(cleaned).not.toContain("json");
    expect(cleaned).toContain("Buy milk");
  });

  it("coordinates explicit vs auto language priority in buildSystemPrompt", () => {
    const recognition = recognizeMultilingualInput("aaj ratri valo khelaychi aahe");
    const autoPrompt = buildSystemPrompt({
      userId: "u1",
      now: new Date("2026-12-17T10:00:00Z"),
      timezone: "Asia/Kolkata",
      preferredVoiceLanguage: "auto",
      recognition,
    });
    expect(autoPrompt).toContain("minglish");
    expect(autoPrompt).toContain("Valorant");

    const explicitEnPrompt = buildSystemPrompt({
      userId: "u1",
      now: new Date("2026-12-17T10:00:00Z"),
      timezone: "Asia/Kolkata",
      preferredVoiceLanguage: "en-IN",
      recognition,
    });
    expect(explicitEnPrompt).toContain("Explicit setting = en-IN");
  });
});
