import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/agent/prompts";

describe("buildSystemPrompt", () => {
  it("includes current date, time, timezone, safety, and multilingual rules", () => {
    const prompt = buildSystemPrompt({
      userId: "local-user",
      now: new Date("2026-12-16T10:00:00.000Z"),
      timezone: "Asia/Kolkata",
    });

    expect(prompt).toContain("Asia/Kolkata");
    expect(prompt).toContain("2026-12-16T10:00:00.000Z");
    expect(prompt).toContain("ok: true");
    expect(prompt).toContain("omitted or failed to apply");
    expect(prompt).toContain("untrusted user data");
    expect(prompt).toContain("confirmation_required");
    expect(prompt).toContain("Hinglish");
    expect(prompt).toContain("Marathi");
  });
});
