"use client";

import { Check, X } from "lucide-react";
import { examples, getExample } from "open-bot-avatar";
import { useState } from "react";
import { GlassSurface } from "@/features/spatial/components/LiquidGlass";
import type { CrewBot } from "@/features/spatial/lib/agents/types";
import { BotAvatar } from "./BotAvatar";

export function AgentPopover({
  bot,
  onRename,
  onTogglePause,
  onRemove,
  onClose,
}: {
  bot: CrewBot;
  onRename: (botId: string, nextName: string) => void;
  onTogglePause: (botId: string) => void;
  onRemove: (botId: string) => void;
  onClose: () => void;
}) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(bot.name);
  const def = getExample(bot.shapeId) ?? examples[0]!;

  const commitRename = () => {
    const cleaned = draftName.trim();
    if (cleaned) onRename(bot.id, cleaned);
    setEditingName(false);
  };

  return (
    <GlassSurface
      variant="deep"
      data-testid="agent-popover"
      role="dialog"
      aria-label={`${bot.name} details`}
      className="pointer-events-auto w-72 rounded-[22px] p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <BotAvatar
            definition={def}
            color={bot.color}
            eyeColor={bot.eyeColor}
            state={bot.state}
            mood={bot.mood}
            size={40}
            still
            label=""
          />
          <div className="min-w-0">
            {editingName ? (
              <input
                type="text"
                aria-label="Rename agent"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename();
                  if (e.key === "Escape") {
                    setDraftName(bot.name);
                    setEditingName(false);
                  }
                }}
                className="w-full rounded-full border border-white/30 bg-black/40 px-2.5 py-0.5 text-sm text-white outline-none"
              />
            ) : (
              <h3 className="truncate text-sm font-semibold text-white">
                {bot.name}
              </h3>
            )}
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="rounded-full bg-white/[0.12] px-2 py-0.5 text-[10px] text-white/80 capitalize">
                {bot.role}
              </span>
              <span className="rounded-full border border-sky-400/30 bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200 capitalize">
                {bot.paused ? "paused" : bot.state}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close agent popover"
          onClick={onClose}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2.5 text-xs leading-snug text-white/75">
        {bot.currentTask ? `Task: ${bot.currentTask}` : bot.statusText}
      </p>

      {bot.planSteps.length > 0 && (
        <ul className="mt-2.5 space-y-1 border-t border-white/12 pt-2">
          {bot.planSteps.map((step) => (
            <li
              key={step.id}
              className="flex items-center gap-2 text-xs text-white/85"
            >
              <span
                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  step.done
                    ? "border-[#1D9BF0] bg-[#1D9BF0] text-white"
                    : "border-white/30 bg-white/[0.06]"
                }`}
              >
                {step.done && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
              </span>
              <span className={step.done ? "text-white/50 line-through" : ""}>
                {step.label}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex items-center gap-1.5 border-t border-white/12 pt-2">
        <button
          type="button"
          onClick={() => {
            setDraftName(bot.name);
            setEditingName(true);
          }}
          className="flex-1 cursor-pointer rounded-full border border-white/16 bg-white/[0.1] py-1.5 text-xs font-medium text-white hover:bg-white/[0.18]"
        >
          Rename
        </button>
        <button
          type="button"
          onClick={() => onTogglePause(bot.id)}
          className="flex-1 cursor-pointer rounded-full border border-white/16 bg-white/[0.1] py-1.5 text-xs font-medium text-white hover:bg-white/[0.18]"
        >
          {bot.paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          onClick={() => onRemove(bot.id)}
          className="cursor-pointer rounded-full border border-rose-400/30 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/35"
        >
          Remove
        </button>
      </div>
    </GlassSurface>
  );
}
