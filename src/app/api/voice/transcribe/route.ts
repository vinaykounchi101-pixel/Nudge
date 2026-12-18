import { voiceProviderFactory } from "@/agent/providers/voice";
import { getCurrentUserId } from "@/lib/constants";
import { ValidationError } from "@/lib/errors";
import { handleRoute, okResponse, parseJsonBody } from "@/server/api/response";
import { voiceService } from "@/server/services/voice.service";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_VOICE_AUDIO_BYTES,
  normalizeAudioMimeType,
  VOICE_LANGUAGES,
  voiceTranscribeJsonSchema,
  type VoiceLanguage,
} from "@/validation/voice.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("audio");
      if (!(file instanceof File)) {
        throw new ValidationError("Audio file field 'audio' is required.", {
          audio: "Missing audio file.",
        });
      }

      const rawMime = file.type.trim() ? file.type : "audio/webm";
      const mimeType = normalizeAudioMimeType(rawMime);
      if (!(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(mimeType)) {
        throw new ValidationError("Unsupported audio MIME type.", {
          mimeType: "Use webm, ogg, mp4, mpeg, wav, aac, or flac.",
        });
      }

      if (file.size <= 0) {
        throw new ValidationError("Audio payload cannot be empty.", {
          audio: "Audio recording is empty.",
        });
      }

      if (file.size > MAX_VOICE_AUDIO_BYTES) {
        throw new ValidationError(
          "Audio payload exceeds maximum 10 MB limit.",
          {
            audio: "Audio file is too large.",
          },
        );
      }

      const rawHint = formData.get("languageHint");
      const languageHint: VoiceLanguage =
        typeof rawHint === "string" &&
        (VOICE_LANGUAGES as readonly string[]).includes(rawHint)
          ? (rawHint as VoiceLanguage)
          : "auto";

      const arrayBuffer = await file.arrayBuffer();
      const result = await voiceService.transcribe(
        userId,
        {
          audioBytes: new Uint8Array(arrayBuffer),
          mimeType,
          languageHint,
        },
        voiceProviderFactory,
      );

      return okResponse({
        transcript: result.transcript,
        detectedLanguage: result.detectedLanguage,
        confidence: result.confidence,
        provider: result.provider,
      });
    }

    const body = await parseJsonBody(request);
    const parsed = voiceTranscribeJsonSchema.parse(body);

    const estimatedBytes = Math.floor((parsed.audioBase64.length * 3) / 4);
    if (estimatedBytes > MAX_VOICE_AUDIO_BYTES) {
      throw new ValidationError("Audio payload exceeds maximum 10 MB limit.", {
        audio: "Audio file is too large.",
      });
    }

    const audioBytes = Uint8Array.from(
      Buffer.from(parsed.audioBase64, "base64"),
    );

    const result = await voiceService.transcribe(
      userId,
      {
        audioBytes,
        mimeType: parsed.mimeType,
        languageHint: parsed.languageHint,
      },
      voiceProviderFactory,
    );

    return okResponse({
      transcript: result.transcript,
      detectedLanguage: result.detectedLanguage,
      confidence: result.confidence,
      provider: result.provider,
    });
  });
}
