import type { VoiceLanguage } from "@/features/agent/types/agent";

export interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

export interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

export interface BrowserSpeechRecognitionEvent {
  readonly results: {
    readonly length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type BrowserSpeechRecognitionConstructor =
  new () => BrowserSpeechRecognition;

export function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isMediaRecorderSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function mapVoiceLanguageToBcp47(language: VoiceLanguage): string {
  switch (language) {
    case "hi-IN":
      return "hi-IN";
    case "mr-IN":
    case "minglish":
      return "mr-IN";
    case "hinglish":
    case "en-IN":
    case "auto":
    default:
      return "en-IN";
  }
}

/**
 * Selects a suitable device voice only if one actually matches the target language.
 * Returns null if no suitable voice is installed so callers can degrade cleanly.
 */
export function findSuitableDeviceVoice(
  voices: SpeechSynthesisVoice[],
  language: VoiceLanguage,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) {
    return null;
  }

  const targetTag = mapVoiceLanguageToBcp47(language).toLowerCase();
  const baseLang = targetTag.split("-")[0] ?? "en";

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === targetTag);
  if (exactMatch) {
    return exactMatch;
  }

  const regionalMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(`${baseLang}-in`),
  );
  if (regionalMatch) {
    return regionalMatch;
  }

  const baseMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(baseLang),
  );
  return baseMatch ?? null;
}
