import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getServerEnv } from "@/lib/env";
import { AppError, ModelUnavailableError, RateLimitError } from "@/lib/errors";
import type {
  ModelAdapterConfig,
  ModelProviderAdapter,
  ResolvedModel,
} from "./types";

export const DEFAULT_GEMINI_MODEL_ID = "gemini-2.5-flash";

function extractStatusCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  const record = error as Record<string, unknown>;
  if (typeof record.statusCode === "number") {
    return record.statusCode;
  }
  if (typeof record.status === "number") {
    return record.status;
  }
  return undefined;
}

export class GeminiProviderAdapter implements ModelProviderAdapter {
  public readonly providerId = "gemini";
  public readonly defaultModelId = DEFAULT_GEMINI_MODEL_ID;

  resolve(config: ModelAdapterConfig): ResolvedModel {
    const env = getServerEnv();
    const apiKey =
      config.apiKey ?? env.GOOGLE_GENERATIVE_AI_API_KEY ?? env.GEMINI_API_KEY;

    if (!apiKey || apiKey.trim().length === 0) {
      throw new ModelUnavailableError(
        "AI provider credentials are not configured.",
      );
    }

    const modelId = config.modelId.trim() || this.defaultModelId;
    const google = createGoogleGenerativeAI({ apiKey });

    return {
      provider: this.providerId,
      modelId,
      model: google(modelId),
      timeoutMs: config.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS,
      maxRetries: config.maxRetries ?? env.AI_MAX_RETRIES,
    };
  }

  classifyError(error: unknown): AppError {
    if (error instanceof AppError) {
      return error;
    }

    const statusCode = extractStatusCode(error);
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    const name = error instanceof Error ? error.name.toLowerCase() : "";

    if (
      statusCode === 429 ||
      message.includes("rate limit") ||
      message.includes("quota") ||
      message.includes("resource_exhausted")
    ) {
      return new RateLimitError(
        "AI provider rate limit reached. Please wait a moment and try again.",
      );
    }

    if (
      name.includes("abort") ||
      name.includes("timeout") ||
      message.includes("timed out") ||
      message.includes("timeout")
    ) {
      return new ModelUnavailableError(
        "The AI request timed out. Please try again.",
      );
    }

    if (
      statusCode === 401 ||
      statusCode === 403 ||
      message.includes("api key") ||
      message.includes("unauthorized") ||
      message.includes("permission")
    ) {
      return new ModelUnavailableError(
        "AI provider authentication failed. Please check server configuration.",
      );
    }

    return new ModelUnavailableError(
      "AI service is temporarily unavailable. Please try again.",
    );
  }
}

export const geminiProviderAdapter = new GeminiProviderAdapter();
