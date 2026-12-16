import type { LanguageModel } from "ai";
import type { AppError } from "@/lib/errors";

export interface ModelAdapterConfig {
  provider: string;
  modelId: string;
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

export interface ResolvedModel {
  provider: string;
  modelId: string;
  model: LanguageModel;
  timeoutMs: number;
  maxRetries: number;
}

export interface ModelProviderAdapter {
  readonly providerId: string;
  readonly defaultModelId: string;
  resolve(config: ModelAdapterConfig): ResolvedModel;
  classifyError(error: unknown): AppError;
}

/**
 * Provider-neutral adapter boundary.
 * Agent orchestration and tools depend only on this interface, never on a concrete provider SDK.
 */
export interface ModelProviderFactory {
  resolve(config?: Partial<ModelAdapterConfig>): ResolvedModel;
  register(adapter: ModelProviderAdapter): void;
  getSupportedProviders(): string[];
  classifyError(provider: string, error: unknown): AppError;
}
