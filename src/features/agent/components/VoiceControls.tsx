"use client";

import {
  Volume2,
  VolumeX,
  RotateCcw,
  Square,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  AgentSettingsPatchInput,
  VoiceLanguage,
  VoiceStyle,
} from "@/features/agent/types/agent";

interface VoiceControlsProps {
  agentEnabled: boolean;
  voiceLanguage: VoiceLanguage;
  voiceAutoSend: boolean;
  voiceTtsEnabled: boolean;
  voiceStyle: VoiceStyle;
  isPlaying: boolean;
  isMuted: boolean;
  hasReplayableText: boolean;
  voiceStatusMessage: string | null;
  onUpdateSettings: (patch: AgentSettingsPatchInput) => void;
  onReplay: () => void;
  onStopAudio: () => void;
  onToggleMute: () => void;
}

const LANGUAGE_OPTIONS: Array<{ value: VoiceLanguage; label: string }> = [
  { value: "auto", label: "Auto (IN)" },
  { value: "en-IN", label: "English (IN)" },
  { value: "hi-IN", label: "Hindi (हिन्दी)" },
  { value: "hinglish", label: "Hinglish" },
  { value: "mr-IN", label: "Marathi (मराठी)" },
];

const STYLE_OPTIONS: Array<{ value: VoiceStyle; label: string }> = [
  { value: "indian-neutral", label: "Indian Neutral" },
  { value: "warm", label: "Warm" },
  { value: "clear", label: "Clear" },
  { value: "concise", label: "Concise" },
];

export function VoiceControls({
  agentEnabled,
  voiceLanguage,
  voiceAutoSend,
  voiceTtsEnabled,
  voiceStyle,
  isPlaying,
  isMuted,
  hasReplayableText,
  voiceStatusMessage,
  onUpdateSettings,
  onReplay,
  onStopAudio,
  onToggleMute,
}: VoiceControlsProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-b border-neutral-200 bg-neutral-50/70 px-4 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-neutral-600">
            <span className="font-medium">Language</span>
            <select
              aria-label="Voice language"
              value={voiceLanguage}
              disabled={!agentEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  voiceLanguage: e.target.value as VoiceLanguage,
                })
              }
              className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-900"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            role="switch"
            aria-checked={voiceTtsEnabled}
            aria-label="Read replies aloud"
            disabled={!agentEnabled}
            onClick={() =>
              onUpdateSettings({ voiceTtsEnabled: !voiceTtsEnabled })
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition-colors ${
              voiceTtsEnabled
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Speak replies</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {hasReplayableText && (
            <>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onReplay}
                disabled={!agentEnabled}
                aria-label="Replay last response"
                className="h-7 px-2 text-xs"
              >
                <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                Replay
              </Button>
              {isPlaying && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onStopAudio}
                  aria-label="Stop audio playback"
                  className="h-7 px-2 text-xs"
                >
                  <Square className="mr-1 h-3 w-3" aria-hidden="true" />
                  Stop
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onToggleMute}
                aria-pressed={isMuted}
                aria-label={
                  isMuted ? "Unmute voice output" : "Mute voice output"
                }
                className="h-7 px-2 text-xs"
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>
            </>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label="Voice preferences"
            className="h-7 px-2 text-xs text-neutral-600"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-2">
          <label className="inline-flex items-center gap-1.5 text-neutral-600">
            <span className="font-medium">Voice style</span>
            <select
              aria-label="Voice style"
              value={voiceStyle}
              disabled={!agentEnabled}
              onChange={(e) =>
                onUpdateSettings({ voiceStyle: e.target.value as VoiceStyle })
              }
              className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-900"
            >
              {STYLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-neutral-700">
            <input
              type="checkbox"
              checked={voiceAutoSend}
              disabled={!agentEnabled}
              onChange={(e) =>
                onUpdateSettings({ voiceAutoSend: e.target.checked })
              }
              className="h-3.5 w-3.5 rounded border-neutral-300"
            />
            <span>Auto-send voice transcript</span>
          </label>
        </div>
      )}

      {voiceStatusMessage && (
        <p role="status" className="mt-1.5 text-[11px] text-neutral-600">
          {voiceStatusMessage}
        </p>
      )}
    </div>
  );
}
