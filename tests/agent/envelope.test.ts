import { describe, expect, it } from "vitest";
import { fail, ok } from "@/agent/shared/envelope";

describe("ToolResultEnvelope", () => {
  it("wraps success payloads with ok: true", () => {
    expect(ok({ id: "1" })).toEqual({ ok: true, data: { id: "1" } });
  });

  it("wraps error payloads with ok: false", () => {
    expect(fail("NOT_FOUND", "Task not found")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Task not found" },
    });
  });
});
