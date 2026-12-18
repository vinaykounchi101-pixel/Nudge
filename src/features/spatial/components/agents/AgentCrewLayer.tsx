"use client";

import { Plus } from "lucide-react";
import { examples, getExample } from "open-bot-avatar";
import { GlassPill, GlassSurface } from "@/features/spatial/components/LiquidGlass";
import type { CrewBot } from "@/features/spatial/lib/agents/types";
import { ActivityDrawer } from "./ActivityDrawer";
import { useAgentCrew } from "./AgentCrewProvider";
import { AgentPopover } from "./AgentPopover";
import { BotAvatar } from "./BotAvatar";
import { CreateAgentSheet } from "./CreateAgentSheet";

const STATE_DOT_COLOR: Record<CrewBot["state"], string> = {
  idle: "bg-emerald-400",
  thinking: "bg-sky-400 animate-pulse",
  working: "bg-amber-400 animate-pulse",
  waiting: "bg-white/40",
  blocked: "bg-rose-400 animate-pulse",
  done: "bg-emerald-300",
};

export function AgentCrewLayer() {
  const ctx = useAgentCrew();
  if (!ctx) return null;

  const {
    crew,
    tier,
    viewportWidth,
    viewportHeight,
    reducedMotion,
    createOpen,
    setCreateOpen,
    setActivityOpen,
    selectedBotId,
    setSelectedBotId,
    createBot,
    renameBot,
    togglePauseBot,
    removeBot,
    dismissBlocked,
    focusChatInput,
  } = ctx;

  const selectedBot =
    crew.slots.find((b) => b?.id === selectedBotId) ?? null;
  const hasEmptySlot = crew.slots.some((b) => b === null);
  const avatarSize = tier === "spatial" ? 64 : tier === "tablet" ? 48 : 32;

  const fromBot = crew.handoff
    ? (crew.slots.find((b) => b?.id === crew.handoff?.fromBotId) ?? null)
    : null;
  const toBot = crew.handoff
    ? (crew.slots.find((b) => b?.id === crew.handoff?.toBotId) ?? null)
    : null;

  return (
    <div
      data-testid="agent-crew-layer"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      <div data-testid="agent-crew-live" aria-live="polite" className="sr-only">
        {crew.announcement}
      </div>

      {/* Mobile docked 32px row above bottom dock */}
      {tier === "mobile" ? (
        <div
          className="pointer-events-none fixed right-0 left-0 flex justify-center px-3"
          style={{
            bottom: "calc(74px + env(safe-area-inset-bottom))",
          }}
        >
          <GlassPill
            data-testid="agent-crew-mobile-dock"
            variant="deep"
            className="pointer-events-auto flex items-center gap-2 px-2.5 py-1"
          >
            {crew.slots.map((bot, idx) => {
              if (!bot) {
                return (
                  <button
                    key={`empty-${idx}`}
                    type="button"
                    aria-label="Create agent"
                    onClick={() => setCreateOpen(true)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-dashed border-white/35 bg-white/[0.06] text-white/80"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                );
              }
              const def = getExample(bot.shapeId) ?? examples[0]!;
              return (
                <button
                  key={bot.id}
                  type="button"
                  data-testid={`agent-bot-${bot.id}`}
                  data-agent-state={bot.state}
                  aria-label={`${bot.name}, ${bot.role}, ${bot.state}`}
                  onClick={() =>
                    setSelectedBotId(selectedBotId === bot.id ? null : bot.id)
                  }
                  className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
                >
                  <BotAvatar
                    definition={def}
                    color={bot.color}
                    eyeColor={bot.eyeColor}
                    state={bot.state}
                    mood={bot.mood}
                    size={32}
                    still={reducedMotion || bot.paused}
                    reducedMotion={reducedMotion}
                    label=""
                  />
                  <span
                    className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-black/60 ${
                      STATE_DOT_COLOR[bot.state]
                    }`}
                  />
                </button>
              );
            })}
            <button
              type="button"
              aria-label="Open activity timeline"
              onClick={() => setActivityOpen(true)}
              className="ml-1 cursor-pointer rounded-full border border-white/20 bg-white/[0.1] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/[0.2]"
            >
              Activity
            </button>
          </GlassPill>
        </div>
      ) : reducedMotion ? (
        /* Reduced-motion static dock row */
        <div
          data-testid="agent-crew-reduced-row"
          className="pointer-events-none fixed bottom-4 left-4 flex items-end gap-3"
        >
          {crew.slots.map((bot, idx) => {
            if (!bot) {
              return (
                <button
                  key={`empty-${idx}`}
                  type="button"
                  aria-label="Create agent"
                  onClick={() => setCreateOpen(true)}
                  className="pointer-events-auto flex h-14 w-14 cursor-pointer flex-col items-center justify-center rounded-full border border-dashed border-white/35 bg-white/[0.08] text-white/80 hover:bg-white/[0.14]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            }
            const def = getExample(bot.shapeId) ?? examples[0]!;
            return (
              <div
                key={bot.id}
                className="pointer-events-auto flex flex-col items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`agent-bot-${bot.id}`}
                  data-agent-state={bot.state}
                  aria-label={`${bot.name}, ${bot.role}, ${bot.state}`}
                  onClick={() =>
                    setSelectedBotId(selectedBotId === bot.id ? null : bot.id)
                  }
                  className="relative cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-white"
                >
                  <BotAvatar
                    definition={def}
                    color={bot.color}
                    eyeColor={bot.eyeColor}
                    state={bot.state}
                    mood={bot.mood}
                    size={avatarSize}
                    still
                    reducedMotion
                    label=""
                  />
                </button>
                <span className="rounded-full border border-white/16 bg-black/60 px-2 py-0.5 text-[10px] text-white/90">
                  {bot.name} · {bot.state}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        /* Spatial / Tablet live foreground bots */
        <>
          {fromBot && toBot && (
            <svg
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 h-full w-full"
            >
              <line
                x1={fromBot.position.x + avatarSize / 2}
                y1={fromBot.position.y + avatarSize / 2}
                x2={toBot.position.x + avatarSize / 2}
                y2={toBot.position.y + avatarSize / 2}
                stroke="rgba(56, 189, 248, 0.78)"
                strokeWidth="2"
                strokeDasharray="5 6"
                strokeLinecap="round"
              />
            </svg>
          )}

          {crew.slots.map((bot, idx) => {
            if (!bot) {
              const slotX = tier === "spatial" ? 28 : 24;
              const slotY =
                tier === "spatial"
                  ? Math.max(88, viewportHeight - 72)
                  : Math.max(88, viewportHeight - 134);
              return (
                <div
                  key={`empty-${idx}`}
                  className="pointer-events-auto fixed top-0 left-0 transition-transform duration-300 ease-out"
                  style={{
                    transform: `translate3d(${slotX}px, ${slotY}px, 0)`,
                  }}
                >
                  <button
                    type="button"
                    aria-label="Create agent"
                    onClick={() => setCreateOpen(true)}
                    className="group flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-white/35 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.4)] transition-colors hover:bg-white/[0.16] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.12]">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>+ Create agent</span>
                  </button>
                </div>
              );
            }

            const def = getExample(bot.shapeId) ?? examples[0]!;
            const clampedX = Math.max(
              16,
              Math.min(viewportWidth - avatarSize - 16, bot.position.x),
            );
            const clampedY = Math.max(
              64,
              Math.min(
                viewportHeight - (tier === "tablet" ? 132 : 84),
                bot.position.y,
              ),
            );
            const isBlocked = bot.state === "blocked";
            const isThinking = bot.state === "thinking";
            const isWorking = bot.state === "working";

            return (
              <div
                key={bot.id}
                className="pointer-events-auto fixed top-0 left-0 transition-transform duration-700 ease-out"
                style={{
                  transform: `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0)`,
                }}
              >
                <div className="relative flex flex-col items-center">
                  {/* Soft floor shadow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 h-2.5 w-11 rounded-full bg-black/50 blur-[3px]"
                  />

                  <button
                    type="button"
                    data-testid={`agent-bot-${bot.id}`}
                    data-agent-state={bot.state}
                    aria-label={`${bot.name}, ${bot.role}, ${bot.state}`}
                    onClick={() =>
                      setSelectedBotId(selectedBotId === bot.id ? null : bot.id)
                    }
                    className="relative cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <BotAvatar
                      definition={def}
                      color={bot.color}
                      eyeColor={bot.eyeColor}
                      state={bot.state}
                      mood={bot.mood}
                      lookAt={bot.lookAt}
                      view={{ yaw: bot.yaw, pitch: 0 }}
                      size={avatarSize}
                      still={bot.paused}
                      reducedMotion={reducedMotion}
                      label=""
                    />
                    <span
                      className={`absolute right-0.5 bottom-0.5 h-3 w-3 rounded-full border-2 border-black/70 ${
                        STATE_DOT_COLOR[bot.state]
                      }`}
                    />
                  </button>

                  {/* Compact live status pill */}
                  {(isThinking || isWorking || bot.state === "done") && (
                    <span className="mt-1 max-w-[160px] truncate rounded-full border border-white/18 bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white shadow-md">
                      {bot.statusText}
                    </span>
                  )}

                  {isBlocked && bot.blockedQuestion && (
                    <button
                      type="button"
                      onClick={() => {
                        dismissBlocked();
                        focusChatInput();
                      }}
                      className="mt-1.5 max-w-[200px] cursor-pointer rounded-2xl border border-amber-400/40 bg-amber-500/20 px-2.5 py-1.5 text-left text-[11px] text-amber-100 shadow-lg hover:bg-amber-500/30"
                    >
                      {bot.blockedQuestion}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* Agent Inspection Popover */}
      {selectedBot && (
        <div
          className={
            tier === "mobile"
              ? "pointer-events-none fixed inset-x-0 bottom-28 z-40 flex justify-center px-3"
              : "pointer-events-none fixed z-40"
          }
          style={
            tier === "mobile"
              ? undefined
              : {
                  left: Math.max(
                    16,
                    Math.min(viewportWidth - 304, selectedBot.position.x),
                  ),
                  top: Math.max(
                    68,
                    Math.min(viewportHeight - 280, selectedBot.position.y - 160),
                  ),
                }
          }
        >
          <AgentPopover
            bot={selectedBot}
            onRename={renameBot}
            onTogglePause={togglePauseBot}
            onRemove={removeBot}
            onClose={() => setSelectedBotId(null)}
          />
        </div>
      )}

      {!hasEmptySlot && selectedBot && (
        <div className="pointer-events-none fixed right-4 bottom-4 z-30 hidden sm:block">
          <GlassSurface
            variant="clear"
            className="pointer-events-auto rounded-full px-3 py-1 text-[11px]"
          >
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="cursor-pointer text-white/85 hover:text-white"
            >
              Crew 3/3 · Replace agent
            </button>
          </GlassSurface>
        </div>
      )}

      {createOpen && (
        <CreateAgentSheet
          slots={crew.slots}
          onCreate={createBot}
          onClose={() => setCreateOpen(false)}
        />
      )}

      <ActivityDrawer />
    </div>
  );
}
