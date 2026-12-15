export interface ModelAdapterConfig {
  provider: string;
  modelId: string;
}

/**
 * Provider-neutral adapter boundary.
 * Concrete provider implementations (Gemini initially) will be wired in Phase 2.
 */
export interface ModelProviderFactory {
  resolve(config: ModelAdapterConfig): unknown;
}
