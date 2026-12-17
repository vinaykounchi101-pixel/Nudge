import { describe, expect, it } from "vitest";
import {
  buildCanonicalVoiceResponse,
  resolveResponseLanguage,
} from "@/lib/multilingual/canonical-response";
import { recognizeMultilingualInput } from "@/lib/multilingual/recognition";

describe("End-to-End Voice Conversation Synchronization (Scenarios A–F)", () => {
  it("Scenario A (Minglish): preserves Valorant proper noun and Marathi/Minglish number pronunciation", () => {
    const query = recognizeMultilingualInput(
      "aaj ratri 10 vajta valo khelaychi aahe",
    );
    expect(query.primaryLanguage).toBe("minglish");
    expect(query.properNouns).toContain("Valorant");

    const canonical = buildCanonicalVoiceResponse({
      responseId: "msg-a",
      conversationId: "conv-1",
      writtenText: "Aaj ratri 10 vajta valo khelaychi aahe.",
      explicitLanguage: "auto",
      queryLanguage: query.primaryLanguage,
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("minglish");
    expect(canonical.spokenText).toContain("daha vajta");
    expect(canonical.spokenText).toContain("Valorant");
  });

  it("Scenario B (Hinglish): recognizes Hinglish and localizes Hindi numbers", () => {
    const query = recognizeMultilingualInput(
      "kal subah 11 baje groceries lana hai",
    );
    expect(query.primaryLanguage).toBe("hinglish");

    const canonical = buildCanonicalVoiceResponse({
      responseId: "msg-b",
      conversationId: "conv-1",
      writtenText: "Kal subah 11 baje groceries lana hai.",
      explicitLanguage: "auto",
      queryLanguage: query.primaryLanguage,
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("hinglish");
    expect(canonical.spokenText).toContain("gyarah baje");
  });

  it("Scenario C (English): Auto mode selects en-IN and matches written/spoken meaning", () => {
    const query = recognizeMultilingualInput("What is my schedule today?");
    expect(query.primaryLanguage).toBe("en-IN");

    const canonical = buildCanonicalVoiceResponse({
      responseId: "msg-c",
      conversationId: "conv-1",
      writtenText: "You have 2 tasks today: Buy milk at 5 PM.",
      explicitLanguage: "auto",
      queryLanguage: query.primaryLanguage,
      voiceStyle: "warm",
      voiceAccent: "en-IN",
    });

    expect(canonical.resolvedLanguage).toBe("en-IN");
    expect(canonical.spokenText).toContain("two tasks");
    expect(canonical.spokenText).toContain("five PM");
  });

  it("Scenario D (Explicit override): Marathi input with explicit English overrides to en-IN", () => {
    const query = recognizeMultilingualInput("आज माझं वेळापत्रक काय आहे?");
    expect(query.primaryLanguage).toBe("mr-IN");

    const resolved = resolveResponseLanguage({
      explicitLanguage: "en-IN",
      queryLanguage: query.primaryLanguage,
      writtenText: "Today at 5 PM: Call dentist.",
    });
    expect(resolved).toBe("en-IN");

    const canonical = buildCanonicalVoiceResponse({
      responseId: "msg-d",
      conversationId: "conv-1",
      writtenText: "Today at 5 PM: Call dentist.",
      explicitLanguage: "en-IN",
      queryLanguage: query.primaryLanguage,
      voiceStyle: "clear",
      voiceAccent: "en-IN",
    });
    expect(canonical.resolvedLanguage).toBe("en-IN");
    expect(canonical.spokenText).toContain("five PM");
  });

  it("Scenario F (Consecutive messages): preserves distinct responseId and conversationId isolation", () => {
    const first = buildCanonicalVoiceResponse({
      responseId: "msg-1",
      conversationId: "conv-1",
      writtenText: "First reply at 10 AM.",
      explicitLanguage: "auto",
      queryLanguage: "en-IN",
      voiceStyle: "indian-neutral",
      voiceAccent: "en-IN",
    });
    const second = buildCanonicalVoiceResponse({
      responseId: "msg-2",
      conversationId: "conv-2",
      writtenText: "Dusra jawab 11 baje.",
      explicitLanguage: "auto",
      queryLanguage: "hinglish",
      voiceStyle: "concise",
      voiceAccent: "en-IN",
    });

    expect(first.responseId).not.toBe(second.responseId);
    expect(first.conversationId).not.toBe(second.conversationId);
    expect(first.resolvedLanguage).toBe("en-IN");
    expect(second.resolvedLanguage).toBe("hinglish");
    expect(second.spokenText).toContain("gyarah baje");
  });
});
