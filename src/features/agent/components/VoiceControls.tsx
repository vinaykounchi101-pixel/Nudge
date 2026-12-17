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
    <div className="border-b border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-4 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-[var(--nudge-text-secondary)]">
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
              className="rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2 py-1 text-xs text-[var(--nudge-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nudge-focus)]"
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
                ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)]"
                : "border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-muted)]"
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
            </>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onToggleMute}
            aria-pressed={isMuted}
            aria-label={isMuted ? "Unmute voice output" : "Mute voice output"}
            className="h-7 px-2 text-xs"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label="Voice preferences"
            className="h-7 px-2 text-xs text-[var(--nudge-text-secondary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[var(--nudge-border)] pt-2">
          <label className="inline-flex items-center gap-1.5 text-[var(--nudge-text-secondary)]">
            <span className="font-medium">Voice style</span>
            <select
              aria-label="Voice style"
              value={voiceStyle}
              disabled={!agentEnabled}
              onChange={(e) =>
                onUpdateSettings({ voiceStyle: e.target.value as VoiceStyle })
              }
              className="rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2 py-1 text-xs text-[var(--nudge-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nudge-focus)]"
            >
              {STYLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--nudge-text-secondary)]">
            <input
              type="checkbox"
              checked={voiceAutoSend}
              disabled={!agentEnabled}
              onChange={(e) =>
                onUpdateSettings({ voiceAutoSend: e.target.checked })
              }
              className="h-3.5 w-3.5 rounded border-[var(--nudge-border-strong)]"
            />
            <span>Auto-send voice transcript</span>
          </label>
        </div>
      )}

      {voiceStatusMessage && (
        <p
          role="status"
          className="mt-1.5 text-[11px] text-[var(--nudge-text-secondary)]"
        >
          {voiceStatusMessage}
        </p>
      )}
    </div>
  );
}
