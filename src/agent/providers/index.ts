import { getServerEnv } from "@/lib/env";
import { AppError, ModelUnavailableError } from "@/lib/errors";
import { geminiProviderAdapter } from "./gemini.adapter";
import type {
  ModelAdapterConfig,
  ModelProviderAdapter,
  ModelProviderFactory,
  ResolvedModel,
} from "./types";

export type {
  ModelAdapterConfig,
  ModelProviderAdapter,
  ModelProviderFactory,
  ResolvedModel,
} from "./types";
export {
  DEFAULT_GEMINI_MODEL_ID,
  GeminiProviderAdapter,
  geminiProviderAdapter,
} from "./gemini.adapter";

export class ProviderRegistryFactory implements ModelProviderFactory {
  private readonly adapters = new Map<string, ModelProviderAdapter>();

  constructor(
    initialAdapters: ModelProviderAdapter[] = [geminiProviderAdapter],
  ) {
    for (const adapter of initialAdapters) {
      this.register(adapter);
    }
  }

  register(adapter: ModelProviderAdapter): void {
    this.adapters.set(adapter.providerId.toLowerCase(), adapter);
  }

  getSupportedProviders(): string[] {
    return Array.from(this.adapters.keys());
  }

  resolve(config?: Partial<ModelAdapterConfig>): ResolvedModel {
    const env = getServerEnv();
    const providerKey = (config?.provider ?? env.AI_PROVIDER)
      .trim()
      .toLowerCase();
    const adapter = this.adapters.get(providerKey);

    if (!adapter) {
      throw new ModelUnavailableError(
        `Configured AI provider "${providerKey}" is not supported.`,
      );
    }

    const modelId = (config?.modelId ?? env.AI_MODEL).trim();

    return adapter.resolve({
      provider: providerKey,
      modelId: modelId || adapter.defaultModelId,
      apiKey: config?.apiKey,
      timeoutMs: config?.timeoutMs ?? env.AI_REQUEST_TIMEOUT_MS,
      maxRetries: config?.maxRetries ?? env.AI_MAX_RETRIES,
    });
  }

  classifyError(provider: string, error: unknown): AppError {
    if (error instanceof AppError) {
      return error;
    }

    const adapter = this.adapters.get(provider.trim().toLowerCase());
    if (adapter) {
      return adapter.classifyError(error);
    }

    return new ModelUnavailableError(
      "AI service is temporarily unavailable. Please try again.",
    );
  }
}

export const modelProviderFactory = new ProviderRegistryFactory();
