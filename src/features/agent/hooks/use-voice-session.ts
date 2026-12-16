"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceLanguage, VoiceStyle } from "@/features/agent/types/agent";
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
  onTranscriptReady: (transcript: string, shouldAutoSend: boolean) => void;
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
  const [isMuted, setIsMuted] = useState(false);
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
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const stopAudio = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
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
          onTranscriptReady(result.transcript, voiceAutoSend);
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
            event.error === "network") &&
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
    (text: string): boolean => {
      if (!isSpeechSynthesisSupported()) {
        return false;
      }
      const voices = window.speechSynthesis.getVoices();
      const suitableVoice = findSuitableDeviceVoice(voices, voiceLanguage);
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
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !agentEnabled || isMutedRef.current) {
        return;
      }

      stopAudio();

      try {
        const result = await synthesizeVoiceSpeech({
          text: trimmed,
          language: voiceLanguage,
          voiceStyle,
        });

        if (isMutedRef.current) {
          return;
        }

        const audio = new Audio(
          `data:${result.mimeType};base64,${result.audioBase64}`,
        );
        audioElementRef.current = audio;
        audio.onended = () => {
          audioElementRef.current = null;
          setIsPlaying(false);
        };
        audio.onerror = () => {
          audioElementRef.current = null;
          setIsPlaying(false);
        };
        setIsPlaying(true);
        await audio.play();
      } catch {
        const usedFallback = speakWithBrowserFallback(trimmed);
        if (!usedFallback) {
          setIsPlaying(false);
          setVoiceStatusMessage(
            "Voice playback unavailable; showing verified text response.",
          );
        }
      }
    },
    [
      agentEnabled,
      speakWithBrowserFallback,
      stopAudio,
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
    isMuted,
    voiceStatusMessage,
    startListening,
    stopListening,
    speakText,
    stopAudio,
    toggleMute,
  };
}
