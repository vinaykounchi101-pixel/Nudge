import { formatTextForSpeech } from "@/lib/multilingual/speech-formatter";
import { ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import {
  agentSettingsService,
  type AgentSettingsService,
} from "@/server/services/agent-settings.service";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_VOICE_AUDIO_BYTES,
  normalizeAudioMimeType,
  voiceSynthesizeSchema,
  type VoiceLanguage,
  type VoiceStyle,
} from "@/validation/voice.schema";

export interface VoiceAdapterContract {
  readonly providerId: string;
  transcribe(input: {
    audioBytes: Uint8Array;
    mimeType: string;
    languageHint: VoiceLanguage;
  }): Promise<{
    transcript: string;
    detectedLanguage: VoiceLanguage;
    confidence: "high" | "medium" | "low";
    provider: string;
    modelId: string;
  }>;
  synthesize(input: {
    text: string;
    language: VoiceLanguage;
    voiceStyle: VoiceStyle;
  }): Promise<{
    audioBase64: string;
    mimeType: string;
    voiceName: string;
    language: VoiceLanguage;
    provider: string;
    modelId: string;
  }>;
}

export interface VoiceProviderFactoryContract {
  resolve(providerId?: string): VoiceAdapterContract;
}

export interface TranscribeAudioInput {
  audioBytes: Uint8Array;
  mimeType: string;
  languageHint?: VoiceLanguage;
}

export interface SynthesizeSpeechInput {
  text: string;
  language?: VoiceLanguage;
  voiceStyle?: VoiceStyle;
}

export class VoiceService {
  constructor(
    private readonly settingsService: Pick<
      AgentSettingsService,
      "assertEnabled"
    > = agentSettingsService,
  ) {}

  async transcribe(
    userId: string,
    input: TranscribeAudioInput,
    providerFactory: VoiceProviderFactoryContract,
  ) {
    await this.settingsService.assertEnabled(userId);

    const mimeType = normalizeAudioMimeType(input.mimeType);
    if (!(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(mimeType)) {
      throw new ValidationError("Unsupported audio MIME type.", {
        mimeType: "Use webm, ogg, mp4, mpeg, wav, aac, or flac.",
      });
    }

    if (input.audioBytes.byteLength === 0) {
      throw new ValidationError("Audio payload cannot be empty.", {
        audio: "Audio recording is empty.",
      });
    }

    if (input.audioBytes.byteLength > MAX_VOICE_AUDIO_BYTES) {
      throw new ValidationError("Audio payload exceeds maximum 10 MB limit.", {
        audio: "Audio file is too large.",
      });
    }

    const languageHint = input.languageHint ?? "auto";
    const startedAt = Date.now();
    const adapter = providerFactory.resolve();
    const result = await adapter.transcribe({
      audioBytes: input.audioBytes,
      mimeType,
      languageHint,
    });

    // Privacy rule (SECURITY.md T13 / §9): log only redacted metadata, never raw audio or transcripts.
    logger.info("Voice transcription completed", {
      provider: result.provider,
      modelId: result.modelId,
      mimeType,
      byteLength: input.audioBytes.byteLength,
      languageHint,
      detectedLanguage: result.detectedLanguage,
      confidence: result.confidence,
      durationMs: Date.now() - startedAt,
    });

    return result;
  }

  async synthesize(
    userId: string,
    input: SynthesizeSpeechInput,
    providerFactory: VoiceProviderFactoryContract,
  ) {
    await this.settingsService.assertEnabled(userId);

    const parsed = voiceSynthesizeSchema.parse(input);
    const { spokenText, resolvedLanguage } = formatTextForSpeech(
      parsed.text,
      parsed.language,
    );
    const startedAt = Date.now();
    const adapter = providerFactory.resolve();
    const result = await adapter.synthesize({
      text: spokenText || parsed.text,
      language: parsed.language === "auto" ? resolvedLanguage : parsed.language,
      voiceStyle: parsed.voiceStyle,
    });

    // Privacy rule (SECURITY.md §9): log only redacted metadata, never full synthesized text.
    logger.info("Voice synthesis completed", {
      provider: result.provider,
      modelId: result.modelId,
      language: result.language,
      voiceName: result.voiceName,
      textLength: parsed.text.length,
      durationMs: Date.now() - startedAt,
    });

    return result;
  }
}

export const voiceService = new VoiceService();
