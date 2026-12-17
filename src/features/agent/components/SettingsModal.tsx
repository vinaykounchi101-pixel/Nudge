"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AgentToggleControl } from "@/features/agent/components/AgentToggleControl";
import type {
  AgentSettingsPatchInput,
  VoiceLanguage,
  VoiceStyle,
} from "@/features/agent/types/agent";
import type { NudgeTheme } from "@/providers/theme-provider";
import { cn } from "@/lib/utils";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: NudgeTheme;
  onSetTheme: (theme: NudgeTheme) => void;
  agentEnabled: boolean;
  isSettingsLoading: boolean;
  isUpdating: boolean;
  voiceLanguage: VoiceLanguage;
  voiceStyle: VoiceStyle;
  voiceTtsEnabled: boolean;
  voiceAutoSend: boolean;
  onToggleAgent: (nextEnabled: boolean) => void;
  onUpdateVoiceSettings: (patch: AgentSettingsPatchInput) => void;
}

export function SettingsModal({
  open,
  onClose,
  theme,
  onSetTheme,
  agentEnabled,
  isSettingsLoading,
  isUpdating,
  voiceLanguage,
  voiceStyle,
  voiceTtsEnabled,
  voiceAutoSend,
  onToggleAgent,
  onUpdateVoiceSettings,
}: SettingsModalProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Settings"
      description="Manage appearance, AI assistant access, and multilingual voice preferences."
    >
      <div className="space-y-5 text-sm">
        {/* Theme */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--nudge-text-muted)] uppercase">
            Appearance
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={theme === "light"}
              onClick={() => onSetTheme("light")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-[var(--nudge-radius-sm)] border px-3 py-2 text-xs font-medium transition-colors",
                theme === "light"
                  ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary-soft)] text-[var(--nudge-primary)]"
                  : "border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-soft)]",
              )}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Light</span>
            </button>
            <button
              type="button"
              aria-pressed={theme === "dark"}
              onClick={() => onSetTheme("dark")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-[var(--nudge-radius-sm)] border px-3 py-2 text-xs font-medium transition-colors",
                theme === "dark"
                  ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary-soft)] text-[var(--nudge-primary)]"
                  : "border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-soft)]",
              )}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </section>

        {/* AI Agent */}
        <section className="space-y-2 border-t border-[var(--nudge-border)] pt-4">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--nudge-text-muted)] uppercase">
            Nudge Assistant
          </h3>
          <div className="flex items-center justify-between gap-3 rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-3 py-2.5">
            <span className="text-xs text-[var(--nudge-text-secondary)]">
              Enable AI assistant &amp; voice tools
            </span>
            <AgentToggleControl
              enabled={agentEnabled}
              isLoading={isSettingsLoading}
              isUpdating={isUpdating}
              onToggle={onToggleAgent}
            />
          </div>
        </section>

        {/* Voice */}
        <section className="space-y-3 border-t border-[var(--nudge-border)] pt-4">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--nudge-text-muted)] uppercase">
            Voice Preferences
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-[var(--nudge-text-secondary)]">
              <span>Language</span>
              <select
                aria-label="Settings voice language"
                value={voiceLanguage}
                disabled={!agentEnabled || isUpdating}
                onChange={(e) =>
                  onUpdateVoiceSettings({
                    voiceLanguage: e.target.value as VoiceLanguage,
                  })
                }
                className="flex h-9 w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2.5 text-xs text-[var(--nudge-text)]"
              >
                <option value="auto">Auto (IN)</option>
                <option value="en-IN">English (IN)</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
                <option value="hinglish">Hinglish</option>
                <option value="mr-IN">Marathi (मराठी)</option>
                <option value="minglish">Minglish (MR+EN)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs text-[var(--nudge-text-secondary)]">
              <span>Voice style</span>
              <select
                aria-label="Settings voice style"
                value={voiceStyle}
                disabled={!agentEnabled || isUpdating}
                onChange={(e) =>
                  onUpdateVoiceSettings({
                    voiceStyle: e.target.value as VoiceStyle,
                  })
                }
                className="flex h-9 w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2.5 text-xs text-[var(--nudge-text)]"
              >
                <option value="indian-neutral">Indian Neutral (Kore)</option>
                <option value="warm">Warm (Aoede)</option>
                <option value="clear">Clear (Puck)</option>
                <option value="concise">Concise (Charon)</option>
              </select>
            </label>
          </div>

          <label className="flex items-center justify-between gap-2 text-xs text-[var(--nudge-text-secondary)]">
            <span>Read verified replies aloud (TTS)</span>
            <input
              type="checkbox"
              checked={voiceTtsEnabled}
              disabled={!agentEnabled || isUpdating}
              onChange={(e) =>
                onUpdateVoiceSettings({ voiceTtsEnabled: e.target.checked })
              }
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs text-[var(--nudge-text-secondary)]">
            <span>Auto-send voice transcript</span>
            <input
              type="checkbox"
              checked={voiceAutoSend}
              disabled={!agentEnabled || isUpdating}
              onChange={(e) =>
                onUpdateVoiceSettings({ voiceAutoSend: e.target.checked })
              }
            />
          </label>
        </section>

        <div className="flex justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
