import { afterEach, describe, expect, it } from "vitest";
import { getServerEnv, resetServerEnvCacheForTest } from "@/lib/env";

describe("getServerEnv", () => {
  afterEach(() => {
    resetServerEnvCacheForTest();
  });

  it("applies safe defaults when optional variables are unset", () => {
    const env = getServerEnv();
    expect(env.APP_TIMEZONE).toBeTruthy();
    expect(env.MAX_AGENT_STEPS).toBeGreaterThan(0);
    expect(env.MAX_HISTORY_MESSAGES).toBeGreaterThan(0);
    expect(env.MAX_OUTPUT_TOKENS).toBeGreaterThan(0);
  });
});
