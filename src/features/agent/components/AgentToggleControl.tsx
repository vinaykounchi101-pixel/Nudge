"use client";

import { Bot, BotOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AgentToggleControlProps {
  enabled: boolean;
  isLoading?: boolean;
  isUpdating?: boolean;
  onToggle: (nextEnabled: boolean) => void;
}

export function AgentToggleControl({
  enabled,
  isLoading = false,
  isUpdating = false,
  onToggle,
}: AgentToggleControlProps) {
  const disabled = isLoading || isUpdating;

  return (
    <div className="flex items-center gap-2.5">
      <Badge variant={enabled ? "medium" : "neutral"}>
        {enabled ? (
          <span className="inline-flex items-center gap-1">
            <Bot className="h-3 w-3" aria-hidden="true" />
            Agent Enabled
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <BotOff className="h-3 w-3" aria-hidden="true" />
            Agent Disabled
          </span>
        )}
      </Badge>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle AI Agent"
        disabled={disabled}
        onClick={() => onToggle(!enabled)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          enabled
            ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary)]"
            : "border-[var(--nudge-border-strong)] bg-[var(--nudge-surface-muted)]"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            enabled ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
