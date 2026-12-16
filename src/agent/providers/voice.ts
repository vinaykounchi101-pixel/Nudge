import { getServerEnv } from "@/lib/env";
import { ModelUnavailableError } from "@/lib/errors";
import { geminiVoiceAdapter } from "./gemini-voice.adapter";
import type { VoiceProviderAdapter, VoiceProviderFactory } from "./voice.types";

export class VoiceProviderRegistryFactory implements VoiceProviderFactory {
  private readonly adapters = new Map<string, VoiceProviderAdapter>();

  constructor(initialAdapters: VoiceProviderAdapter[] = [geminiVoiceAdapter]) {
    for (const adapter of initialAdapters) {
      this.register(adapter);
    }
  }

  register(adapter: VoiceProviderAdapter): void {
    this.adapters.set(adapter.providerId.toLowerCase(), adapter);
  }

  getSupportedProviders(): string[] {
    return Array.from(this.adapters.keys());
  }

  resolve(providerId?: string): VoiceProviderAdapter {
    const env = getServerEnv();
    const target = (providerId ?? env.AI_PROVIDER).trim().toLowerCase();
    const adapter = this.adapters.get(target);
    if (!adapter) {
      throw new ModelUnavailableError(
        `Configured voice provider "${target}" is not supported.`,
      );
    }
    return adapter;
  }
}

export const voiceProviderFactory = new VoiceProviderRegistryFactory();
