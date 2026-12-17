import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { ModelUnavailableError } from "@/lib/errors";
import {
  VOICE_LANGUAGES,
  type VoiceLanguage,
  type VoiceStyle,
} from "@/validation/voice.schema";
import { geminiProviderAdapter } from "./gemini.adapter";
import type {
  VoiceProviderAdapter,
  VoiceSynthesizeRequest,
  VoiceSynthesizeResult,
  VoiceTranscribeRequest,
  VoiceTranscribeResult,
} from "./voice.types";

export const DEFAULT_GEMINI_TRANSCRIPTION_MODEL_ID = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_TTS_MODEL_ID = "gemini-2.5-flash-preview-tts";

const transcriptionPayloadSchema = z.object({
  transcript: z.string(),
  detectedLanguage: z.enum(VOICE_LANGUAGES).catch("auto"),
  confidence: z.enum(["high", "medium", "low"]).catch("medium"),
});

const VOICE_STYLE_TO_PREBUILT: Record<VoiceStyle, string> = {
  "indian-neutral": "Kore",
  warm: "Aoede",
  clear: "Puck",
  concise: "Charon",
};

/**
 * Wraps raw 16-bit signed little-endian PCM audio in a standard 44-byte RIFF/WAVE header.
 */
export function pcm16ToWav(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  numChannels = 1,
): Uint8Array {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);

  new Uint8Array(buffer, 44).set(pcmBytes);
  return new Uint8Array(buffer);
}

function parsePcmSampleRate(mimeType: string): number {
  const match = /rate=(\d+)/i.exec(mimeType);
  const parsed = match?.[1] ? Number.parseInt(match[1], 10) : 24000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24000;
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function buildTranscriptionPrompt(languageHint: VoiceLanguage): string {
  const hintLine =
    languageHint === "auto"
      ? "Detect whether the speaker is using English (en-IN), Hindi (hi-IN), Hinglish (hinglish — Hindi mixed with English in Latin script), Marathi (mr-IN), or Minglish (minglish — Marathi mixed with English in Latin script)."
      : `Language hint from user: ${languageHint}. Prefer this language unless the audio is clearly in another supported language (en-IN, hi-IN, hinglish, mr-IN, minglish).`;

  return [
    "Transcribe the user's spoken audio accurately for a task-management assistant.",
    hintLine,
    "Preserve task names, proper nouns (e.g., Valorant, YouTube, Google, iPhone), numbers, dates, and times faithfully. Do not translate unless the user spoke in that script; for Hinglish or Minglish, transcribe naturally in Latin script.",
    'Respond ONLY with a valid JSON object: {"transcript": string, "detectedLanguage": "en-IN" | "hi-IN" | "hinglish" | "mr-IN" | "minglish" | "auto", "confidence": "high" | "medium" | "low"}.',
  ].join("\n");
}

export class GeminiVoiceAdapter implements VoiceProviderAdapter {
  public readonly providerId = "gemini";

  private getApiKey(): string {
    const env = getServerEnv();
    const apiKey = env.GOOGLE_GENERATIVE_AI_API_KEY ?? env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      throw new ModelUnavailableError(
        "Voice provider credentials are not configured.",
      );
    }
    return apiKey;
  }

  async transcribe(
    input: VoiceTranscribeRequest,
  ): Promise<VoiceTranscribeResult> {
    const env = getServerEnv();
    const apiKey = this.getApiKey();
    const modelId =
      env.AI_TRANSCRIPTION_MODEL.trim() ||
      env.AI_MODEL.trim() ||
      DEFAULT_GEMINI_TRANSCRIPTION_MODEL_ID;

    try {
      const google = createGoogleGenerativeAI({ apiKey });
      const result = await generateText({
        model: google(modelId),
        maxOutputTokens: Math.min(env.MAX_OUTPUT_TOKENS, 1024),
        maxRetries: env.AI_MAX_RETRIES,
        abortSignal: AbortSignal.timeout(env.AI_REQUEST_TIMEOUT_MS),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: buildTranscriptionPrompt(input.languageHint),
              },
              {
                type: "file",
                data: input.audioBytes,
                mediaType: input.mimeType,
              },
            ],
          },
        ],
      });

      const jsonText = extractJsonObject(result.text);
      let parsedPayload: z.infer<typeof transcriptionPayloadSchema>;
      try {
        parsedPayload = transcriptionPayloadSchema.parse(JSON.parse(jsonText));
      } catch {
        parsedPayload = {
          transcript: result.text.trim(),
          detectedLanguage:
            input.languageHint === "auto" ? "auto" : input.languageHint,
          confidence: "low",
        };
      }

      return {
        transcript: parsedPayload.transcript.trim(),
        detectedLanguage: parsedPayload.detectedLanguage,
        confidence: parsedPayload.confidence,
        provider: this.providerId,
        modelId,
      };
    } catch (error) {
      throw geminiProviderAdapter.classifyError(error);
    }
  }

  async synthesize(
    input: VoiceSynthesizeRequest,
  ): Promise<VoiceSynthesizeResult> {
    const env = getServerEnv();
    const apiKey = this.getApiKey();
    const modelId = env.AI_TTS_MODEL.trim() || DEFAULT_GEMINI_TTS_MODEL_ID;
    const voiceName = VOICE_STYLE_TO_PREBUILT[input.voiceStyle] ?? "Kore";

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(env.AI_REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: input.text,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        }),
      });

      if (!response.ok) {
        throw { statusCode: response.status, message: response.statusText };
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: {
                mimeType?: string;
                data?: string;
              };
            }>;
          };
        }>;
      };

      const inlineData = payload.candidates?.[0]?.content?.parts?.find(
        (part) => part.inlineData?.data,
      )?.inlineData;

      if (!inlineData?.data) {
        throw new ModelUnavailableError(
          "Voice synthesis returned no audio output.",
        );
      }

      const rawMime = inlineData.mimeType ?? "audio/L16;rate=24000";
      if (rawMime.toLowerCase().startsWith("audio/l16")) {
        const pcmBytes = Uint8Array.from(
          Buffer.from(inlineData.data, "base64"),
        );
        const wavBytes = pcm16ToWav(pcmBytes, parsePcmSampleRate(rawMime));
        return {
          audioBase64: Buffer.from(wavBytes).toString("base64"),
          mimeType: "audio/wav",
          voiceName,
          language: input.language,
          provider: this.providerId,
          modelId,
        };
      }

      return {
        audioBase64: inlineData.data,
        mimeType: rawMime,
        voiceName,
        language: input.language,
        provider: this.providerId,
        modelId,
      };
    } catch (error) {
      throw geminiProviderAdapter.classifyError(error);
    }
  }
}

export const geminiVoiceAdapter = new GeminiVoiceAdapter();
