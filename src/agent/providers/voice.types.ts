import type { VoiceLanguage, VoiceStyle } from "@/validation/voice.schema";

export interface VoiceTranscribeRequest {
  audioBytes: Uint8Array;
  mimeType: string;
  languageHint: VoiceLanguage;
}

export interface VoiceTranscribeResult {
  transcript: string;
  detectedLanguage: VoiceLanguage;
  confidence: "high" | "medium" | "low";
  provider: string;
  modelId: string;
}

export interface VoiceSynthesizeRequest {
  text: string;
  language: VoiceLanguage;
  voiceStyle: VoiceStyle;
}

export interface VoiceSynthesizeResult {
  audioBase64: string;
  mimeType: string;
  voiceName: string;
  language: VoiceLanguage;
  provider: string;
  modelId: string;
}

/**
 * Provider-neutral voice capability contract (D-02, D-03).
 * Decouples VoiceService from Gemini or any future speech/TTS provider.
 */
export interface VoiceProviderAdapter {
  readonly providerId: string;
  transcribe(input: VoiceTranscribeRequest): Promise<VoiceTranscribeResult>;
  synthesize(input: VoiceSynthesizeRequest): Promise<VoiceSynthesizeResult>;
}

export interface VoiceProviderFactory {
  resolve(providerId?: string): VoiceProviderAdapter;
  register(adapter: VoiceProviderAdapter): void;
  getSupportedProviders(): string[];
}
