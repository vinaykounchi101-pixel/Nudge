import { z } from "zod";

export const VOICE_LANGUAGES = [
  "auto",
  "en-IN",
  "hi-IN",
  "hinglish",
  "mr-IN",
  "minglish",
] as const;

export type VoiceLanguage = (typeof VOICE_LANGUAGES)[number];

export const VOICE_ACCENTS = [
  "en-IN",
  "en-US",
  "en-GB",
  "en-AU",
] as const;

export type VoiceAccent = (typeof VOICE_ACCENTS)[number];

export const VOICE_STYLES = [
  "indian-neutral",
  "warm",
  "clear",
  "concise",
] as const;

export type VoiceStyle = (typeof VOICE_STYLES)[number];

export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
  "audio/flac",
] as const;

export const MAX_VOICE_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export function normalizeAudioMimeType(mimeType: string): string {
  return mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
}

export const voiceTranscribeJsonSchema = z.object({
  audioBase64: z.string().min(1, "Audio payload is required."),
  mimeType: z
    .string()
    .min(1, "Audio MIME type is required.")
    .transform(normalizeAudioMimeType)
    .refine(
      (value) =>
        (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(value),
      {
        message:
          "Unsupported audio format. Use webm, ogg, mp4, mpeg, wav, aac, or flac.",
      },
    ),
  languageHint: z.enum(VOICE_LANGUAGES).default("auto"),
});

export const voiceSynthesizeSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Text to synthesize is required.")
    .max(4000, "Text to synthesize must be at most 4000 characters."),
  language: z.enum(VOICE_LANGUAGES).default("auto"),
  voiceStyle: z.enum(VOICE_STYLES).default("indian-neutral"),
});

export type VoiceTranscribeJsonInput = z.infer<
  typeof voiceTranscribeJsonSchema
>;
export type VoiceSynthesizeInput = z.infer<typeof voiceSynthesizeSchema>;
