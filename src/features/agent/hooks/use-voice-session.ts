"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  VoiceLanguage,
  VoiceStyle,
  VoiceSynthesizeResponse,
} from "@/features/agent/types/agent";
import type { VoiceAccent } from "@/validation/voice.schema";
import {
  synthesizeVoiceSpeech,
  transcribeVoiceAudio,
} from "@/features/agent/utils/agent-api";
import {
  findSuitableDeviceVoice,
  getSpeechRecognitionConstructor,
  isMediaRecorderSupported,
  isSpeechSynthesisSupported,
  mapVoiceLanguageToBcp47,
  type BrowserSpeechRecognition,
} from "@/features/agent/utils/voice-browser";

interface UseVoiceSessionOptions {
  agentEnabled: boolean;
  voiceLanguage: VoiceLanguage;
  voiceStyle: VoiceStyle;
  voiceAutoSend: boolean;
  onTranscriptReady: (
    transcript: string,
    shouldAutoSend: boolean,
    detectedLanguage?: VoiceLanguage,
  ) => void;
}

export interface SpeakTextOptions {
  languageOverride?: VoiceLanguage;
  responseId?: string;
  conversationId?: string | null;
}

export function useVoiceSession({
  agentEnabled,
  voiceLanguage,
  voiceStyle,
  voiceAutoSend,
  onTranscriptReady,
}: UseVoiceSessionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const saved = window.localStorage.getItem("nudge.voice.volume");
    const parsed = saved ? Number.parseFloat(saved) : 1;
    return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 1;
  });
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>("en-IN");
  const [voiceStatusMessage, setVoiceStatusMessage] = useState<string | null>(
    null,
  );

  const [capabilities, setCapabilities] = useState({
    webSpeech: false,
    mediaRecorder: false,
    browserTts: false,
  });

  useEffect(() => {
    setCapabilities({
      webSpeech: getSpeechRecognitionConstructor() !== null,
      mediaRecorder: isMediaRecorderSupported(),
      browserTts: isSpeechSynthesisSupported(),
    });
  }, []);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const synthAbortRef = useRef<AbortController | null>(null);
  const synthCacheRef = useRef<Map<string, VoiceSynthesizeResponse>>(new Map());
  const playbackGenRef = useRef(0);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const stopAudio = useCallback(() => {
    playbackGenRef.current += 1;
    if (synthAbortRef.current) {
      synthAbortRef.current.abort();
      synthAbortRef.current = null;
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
  }, []);

  const pauseAudio = useCallback(() => {
    if (audioElementRef.current && !audioElementRef.current.paused) {
      audioElementRef.current.pause();
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      window.speechSynthesis.speaking &&
      !window.speechSynthesis.paused
    ) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
      setIsPaused(true);
    }
  }, []);

  const resumeAudio = useCallback(async () => {
    if (audioElementRef.current && audioElementRef.current.paused) {
      try {
        audioElementRef.current.volume = isMutedRef.current
          ? 0
          : volumeRef.current;
        await audioElementRef.current.play();
        setIsPlaying(true);
        setIsPaused(false);
      } catch {
        setIsPlaying(false);
        setIsPaused(false);
      }
      return;
    }
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      window.speechSynthesis.paused
    ) {
      window.speechSynthesis.resume();
      setIsPlaying(true);
      setIsPaused(false);
    }
  }, []);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("nudge.voice.volume", String(clamped));
    }
    if (audioElementRef.current) {
      audioElementRef.current.volume = isMutedRef.current ? 0 : clamped;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stopAudio]);

  const startRecorderFallback = useCallback(async () => {
    if (!isMediaRecorderSupported()) {
      setVoiceStatusMessage(
        "Voice input is unavailable in this browser. Please type your message.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        recorderRef.current = null;
        setIsListening(false);

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        audioChunksRef.current = [];

        if (blob.size === 0) {
          setVoiceStatusMessage("No audio was captured. Try speaking again.");
          return;
        }

        setIsTranscribing(true);
        setVoiceStatusMessage("Transcribing with Gemini...");
        try {
          const result = await transcribeVoiceAudio({
            audioBlob: blob,
            languageHint: voiceLanguage,
          });
          if (!result.transcript) {
            setVoiceStatusMessage(
              "Could not hear speech clearly. Please try again or type.",
            );
            return;
          }
          setVoiceStatusMessage(
            voiceAutoSend
              ? `Transcribed (${result.detectedLanguage}) and sent.`
              : `Transcribed (${result.detectedLanguage}). Review before sending.`,
          );
          onTranscriptReady(
            result.transcript,
            voiceAutoSend,
            result.detectedLanguage,
          );
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : "Transcription failed. Please type your message.";
          setVoiceStatusMessage(message);
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsListening(true);
      setVoiceStatusMessage(
        "Listening (Gemini transcription)... Click mic to stop.",
      );
    } catch {
      setIsListening(false);
      setVoiceStatusMessage(
        "Microphone access denied or unavailable. Typed chat remains ready.",
      );
    }
  }, [onTranscriptReady, voiceAutoSend, voiceLanguage]);

  const startListening = useCallback(async () => {
    if (!agentEnabled || isListening || isTranscribing) {
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      await startRecorderFallback();
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognitionRef.current = recognition;
      recognition.lang = mapVoiceLanguageToBcp47(voiceLanguage);
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() ?? "";
        if (!transcript) {
          setVoiceStatusMessage("No speech detected. Try again or type.");
          return;
        }
        setVoiceStatusMessage(
          voiceAutoSend
            ? "Voice captured and sent."
            : "Transcript ready below. Review or edit before sending.",
        );
        onTranscriptReady(transcript, voiceAutoSend);
      };

      recognition.onerror = (event) => {
        recognitionRef.current = null;
        setIsListening(false);
        if (
          (event.error === "service-not-allowed" ||
            event.error === "network" ||
            event.error === "no-speech" ||
            event.error === "aborted") &&
          isMediaRecorderSupported()
        ) {
          void startRecorderFallback();
          return;
        }
        setVoiceStatusMessage(
          event.error === "not-allowed"
            ? "Microphone permission denied. Typed chat remains available."
            : "Browser speech recognition failed. You can type or retry.",
        );
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognition.start();
      setIsListening(true);
      setVoiceStatusMessage("Listening... Speak now.");
    } catch {
      await startRecorderFallback();
    }
  }, [
    agentEnabled,
    isListening,
    isTranscribing,
    onTranscriptReady,
    startRecorderFallback,
    voiceAutoSend,
    voiceLanguage,
  ]);

  const speakWithBrowserFallback = useCallback(
    (text: string, targetLanguage: VoiceLanguage = voiceLanguage): boolean => {
      if (!isSpeechSynthesisSupported()) {
        return false;
      }
      const voices = window.speechSynthesis.getVoices();
      const suitableVoice = findSuitableDeviceVoice(voices, targetLanguage);
      if (!suitableVoice) {
        return false;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = suitableVoice;
      utterance.lang = suitableVoice.lang;
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      setIsPlaying(true);
      window.speechSynthesis.speak(utterance);
      return true;
    },
    [voiceLanguage],
  );

  const speakText = useCallback(
    async (text: string, options?: SpeakTextOptions) => {
      const trimmed = text.trim();
      if (!trimmed || !agentEnabled || isMutedRef.current) {
        return;
      }

      stopAudio();
      const generation = playbackGenRef.current;
      const effectiveLanguage = options?.languageOverride ?? voiceLanguage;
      const cacheKey = `${effectiveLanguage}::${voiceStyle}::${voiceAccent}::${trimmed}`;
      const controller = new AbortController();
      synthAbortRef.current = controller;

      try {
        let result = synthCacheRef.current.get(cacheKey);
        if (!result) {
          result = await synthesizeVoiceSpeech(
            {
              text: trimmed,
              language: effectiveLanguage,
              voiceStyle,
            },
            controller.signal,
          );
          if (!result.audioBase64 || !result.mimeType) {
            throw new Error("Invalid audio payload received from synthesis.");
          }
          if (synthCacheRef.current.size >= 20) {
            const oldestKey = synthCacheRef.current.keys().next().value;
            if (oldestKey !== undefined) {
              synthCacheRef.current.delete(oldestKey);
            }
          }
          synthCacheRef.current.set(cacheKey, result);
        }

        if (isMutedRef.current || playbackGenRef.current !== generation) {
          return;
        }

        const audio = new Audio(
          `data:${result.mimeType};base64,${result.audioBase64}`,
        );
        audio.volume = isMutedRef.current ? 0 : volumeRef.current;
        audioElementRef.current = audio;
        audio.onended = () => {
          if (audioElementRef.current === audio) {
            audioElementRef.current = null;
          }
          setIsPlaying(false);
          setIsPaused(false);
        };
        audio.onerror = () => {
          if (audioElementRef.current === audio) {
            audioElementRef.current = null;
          }
          setIsPlaying(false);
          setIsPaused(false);
          setVoiceStatusMessage(
            "Audio decoding failed; showing verified text response.",
          );
        };
        setIsPlaying(true);
        setIsPaused(false);
        setVoiceStatusMessage(null);
        await audio.play();
      } catch (err) {
        if (
          (err instanceof DOMException && err.name === "AbortError") ||
          playbackGenRef.current !== generation
        ) {
          return;
        }
        if (err instanceof DOMException && err.name === "NotAllowedError") {
          setIsPlaying(false);
          setIsPaused(false);
          setVoiceStatusMessage(
            "Autoplay blocked by browser. Click Replay to hear response.",
          );
          return;
        }
        const usedFallback = speakWithBrowserFallback(
          trimmed,
          effectiveLanguage,
        );
        if (!usedFallback) {
          setIsPlaying(false);
          setIsPaused(false);
          const msg =
            err instanceof Error && err.message
              ? err.message
              : "Voice playback unavailable; showing verified text response.";
          setVoiceStatusMessage(msg);
        }
      } finally {
        if (synthAbortRef.current === controller) {
          synthAbortRef.current = null;
        }
      }
    },
    [
      agentEnabled,
      speakWithBrowserFallback,
      stopAudio,
      voiceAccent,
      voiceLanguage,
      voiceStyle,
    ],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopAudio();
      }
      return next;
    });
  }, [stopAudio]);

  return {
    canUseVoiceInput: capabilities.webSpeech || capabilities.mediaRecorder,
    canUseBrowserTts: capabilities.browserTts,
    isListening,
    isTranscribing,
    isPlaying,
    isPaused,
    isMuted,
    volume,
    voiceAccent,
    voiceStatusMessage,
    startListening,
    stopListening,
    speakText,
    pauseAudio,
    resumeAudio,
    stopAudio,
    setVolume,
    setVoiceAccent,
    toggleMute,
  };
}
