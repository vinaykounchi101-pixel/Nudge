import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_GEMINI_MODEL_ID,
  GeminiProviderAdapter,
  ProviderRegistryFactory,
} from "@/agent/providers";
import type {
  ModelAdapterConfig,
  ModelProviderAdapter,
  ResolvedModel,
} from "@/agent/providers/types";
import { resetServerEnvCacheForTest } from "@/lib/env";
import { ModelUnavailableError, RateLimitError } from "@/lib/errors";

describe("Provider-independent AI architecture & Gemini adapter", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCacheForTest();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCacheForTest();
  });

  it("resolves Gemini adapter from AI_PROVIDER and AI_MODEL independently", () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_MODEL = "gemini-2.5-pro";
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-key-placeholder";

    const factory = new ProviderRegistryFactory();
    const resolved = factory.resolve();

    expect(resolved.provider).toBe("gemini");
    expect(resolved.modelId).toBe("gemini-2.5-pro");
    expect(resolved.model).toBeDefined();
  });

  it("falls back to DEFAULT_GEMINI_MODEL_ID when AI_MODEL is empty", () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.AI_MODEL = "";
    process.env.GEMINI_API_KEY = "test-key-placeholder";

    const factory = new ProviderRegistryFactory();
    const resolved = factory.resolve();

    expect(resolved.modelId).toBe(DEFAULT_GEMINI_MODEL_ID);
  });

  it("throws ModelUnavailableError without leaking secrets when API key is missing", () => {
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const adapter = new GeminiProviderAdapter();
    expect(() =>
      adapter.resolve({ provider: "gemini", modelId: "gemini-2.5-flash" }),
    ).toThrow(ModelUnavailableError);
  });

  it("supports registering custom providers without modifying orchestration", () => {
    const customAdapter: ModelProviderAdapter = {
      providerId: "custom-llm",
      defaultModelId: "custom-v1",
      resolve(config: ModelAdapterConfig): ResolvedModel {
        return {
          provider: "custom-llm",
          modelId: config.modelId,
          model: {
            specificationVersion: "v3",
          } as unknown as ResolvedModel["model"],
          timeoutMs: 10000,
          maxRetries: 1,
        };
      },
      classifyError: () => new ModelUnavailableError("Custom failure"),
    };

    const factory = new ProviderRegistryFactory([customAdapter]);
    const resolved = factory.resolve({
      provider: "custom-llm",
      modelId: "custom-v2",
    });

    expect(resolved.provider).toBe("custom-llm");
    expect(resolved.modelId).toBe("custom-v2");
  });

  it("classifies rate limits, timeouts, and auth errors safely", () => {
    const adapter = new GeminiProviderAdapter();

    expect(adapter.classifyError({ statusCode: 429 })).toBeInstanceOf(
      RateLimitError,
    );
    expect(
      adapter.classifyError(new Error("Request timed out after 30s")),
    ).toBeInstanceOf(ModelUnavailableError);
    expect(adapter.classifyError({ statusCode: 401 })).toBeInstanceOf(
      ModelUnavailableError,
    );

    const unknownErr = adapter.classifyError(
      new Error("secret-key-leaked-in-raw-error"),
    );
    expect(unknownErr).toBeInstanceOf(ModelUnavailableError);
    expect(unknownErr.message).not.toContain("secret-key-leaked-in-raw-error");
  });
});
