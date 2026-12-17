import {
  recognizeMultilingualInput,
  type DetectedLanguage,
} from "./recognition";
import { formatTextForSpeech } from "./speech-formatter";
import type {
  VoiceAccent,
  VoiceLanguage,
  VoiceStyle,
} from "@/validation/voice.schema";

export interface CanonicalVoiceResponse {
  responseId: string;
  conversationId: string | null;
  writtenText: string;
  spokenText: string;
  resolvedLanguage: DetectedLanguage;
  voiceStyle: VoiceStyle;
  voiceAccent: VoiceAccent;
}

export function resolveResponseLanguage(params: {
  explicitLanguage: VoiceLanguage;
  queryLanguage?: DetectedLanguage | null;
  writtenText: string;
}): DetectedLanguage {
  if (params.explicitLanguage !== "auto") {
    return params.explicitLanguage;
  }

  const trimmed = params.writtenText.trim();
  const hasLetters = /[A-Za-z\u0900-\u097F]/.test(trimmed);
  if (!hasLetters) {
    return params.queryLanguage ?? "en-IN";
  }

  const recognized = recognizeMultilingualInput(trimmed);

  // Disambiguate Latin-script Hindi/Marathi when the query context already established Hinglish/Minglish.
  if (
    recognized.primaryLanguage === "hi-IN" &&
    recognized.script === "latin" &&
    params.queryLanguage === "hinglish"
  ) {
    return "hinglish";
  }
  if (
    recognized.primaryLanguage === "mr-IN" &&
    recognized.script === "latin" &&
    params.queryLanguage === "minglish"
  ) {
    return "minglish";
  }

  return recognized.primaryLanguage;
}

export function buildCanonicalVoiceResponse(params: {
  responseId: string;
  conversationId: string | null;
  writtenText: string;
  explicitLanguage: VoiceLanguage;
  queryLanguage?: DetectedLanguage | null;
  voiceStyle: VoiceStyle;
  voiceAccent: VoiceAccent;
}): CanonicalVoiceResponse {
  const resolvedLanguage = resolveResponseLanguage({
    explicitLanguage: params.explicitLanguage,
    queryLanguage: params.queryLanguage,
    writtenText: params.writtenText,
  });

  const { spokenText } = formatTextForSpeech(
    params.writtenText,
    resolvedLanguage,
  );

  return {
    responseId: params.responseId,
    conversationId: params.conversationId,
    writtenText: params.writtenText,
    spokenText: spokenText || params.writtenText.trim(),
    resolvedLanguage,
    voiceStyle: params.voiceStyle,
    voiceAccent: params.voiceAccent,
  };
}
