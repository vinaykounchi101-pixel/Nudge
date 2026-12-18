"use client";

import { ChevronRight, X } from "lucide-react";
import { examples, getExample } from "open-bot-avatar";
import { useState, type FormEvent } from "react";
import {
  GlassSegmented,
  GlassSurface,
  type SegmentedOption,
} from "@/features/spatial/components/LiquidGlass";
import type {
  AgentMood,
  AgentRole,
  CreateBotInput,
  CrewSlots,
} from "@/features/spatial/lib/agents/types";
import { BotAvatar } from "./BotAvatar";

const COLOR_SWATCHES = [
  "#38bdf8",
  "#ff6a1a",
  "#22c55e",
  "#a855f7",
  "#f43f5e",
  "#eab308",
] as const;

const EYE_SWATCHES = ["#151515", "#ffffff", "#0ea5e9", "#f59e0b"] as const;

const ROLE_OPTIONS: readonly SegmentedOption<AgentRole>[] = [
  { value: "planner", label: "Planner" },
  { value: "builder", label: "Builder" },
  { value: "reviewer", label: "Reviewer" },
];

export function CreateAgentSheet({
  slots,
  onCreate,
  onClose,
}: {
  slots: CrewSlots;
  onCreate: (
    input: CreateBotInput,
    replaceBotId?: string,
  ) => { ok: boolean; replaceRequired: boolean };
  onClose: () => void;
}) {
  const existingBots = slots.filter(
    (b): b is NonNullable<CrewSlots[number]> => b !== null,
  );
  const isFull = existingBots.length >= 3;

  const [replaceBotId, setReplaceBotId] = useState<string | undefined>(
    undefined,
  );
  const [name, setName] = useState("Echo");
  const [role, setRole] = useState<AgentRole>("planner");
  const [shapeId, setShapeId] = useState<string>(examples[0]?.id ?? "lightbulb");
  const [color, setColor] = useState<string>(COLOR_SWATCHES[2]);
  const [eyeColor, setEyeColor] = useState<string>(EYE_SWATCHES[0]);
  const [preferredMood, setPreferredMood] = useState<AgentMood>("happy");

  const activeShape = getExample(shapeId) ?? examples[0]!;

  const needsReplacementChoice = isFull && !replaceBotId;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (needsReplacementChoice) return;
    const res = onCreate(
      {
        name: name.trim() || "Agent",
        role,
        shapeId,
        color,
        eyeColor,
        preferredMood,
      },
      replaceBotId,
    );
    if (res.ok) onClose();
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <GlassSurface
        variant="deep"
        role="dialog"
        aria-modal="true"
        aria-label="Create agent"
        className="max-h-[90dvh] w-full max-w-[440px] overflow-y-auto rounded-[28px] p-5 shadow-[0_32px_80px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
          <div>
            <h2 className="text-base font-semibold text-white">Create agent</h2>
            <p className="text-xs text-white/60">
              {isFull
                ? "Crew has 3/3 slots filled"
                : `Slot ${existingBots.length + 1} of 3`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close create agent sheet"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {needsReplacementChoice ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm font-medium text-white/90">
              Replace an existing agent to add a new one:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {existingBots.map((bot) => {
                const def = getExample(bot.shapeId) ?? examples[0]!;
                return (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => setReplaceBotId(bot.id)}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/18 bg-white/[0.08] px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.16]"
                  >
                    <div className="flex items-center gap-3">
                      <BotAvatar
                        definition={def}
                        color={bot.color}
                        eyeColor={bot.eyeColor}
                        size={36}
                        still
                        label=""
                      />
                    <div>
                      <div className="text-sm font-medium text-white">
                        Replace {bot.name}
                      </div>
                      <div className="text-xs text-white/60 capitalize">
                        Slot {bot.slot + 1} · {bot.role}
                      </div>
                    </div>
                  </div>
                    <ChevronRight className="h-4 w-4 text-white/60" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center rounded-2xl border border-white/14 bg-white/[0.06] p-2">
                <BotAvatar
                  definition={activeShape}
                  color={color}
                  eyeColor={eyeColor}
                  mood={preferredMood}
                  size={64}
                  label={`${name} preview`}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <label
                  className="block text-xs text-white/70"
                  htmlFor="agent-name-input"
                >
                  Agent name
                </label>
                <input
                  id="agent-name-input"
                  aria-label="Agent name"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Echo"
                  className="w-full rounded-full border border-white/22 bg-white/[0.08] px-3.5 py-2 text-sm text-white placeholder:text-white/45 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs text-white/70">Role</span>
              <GlassSegmented
                ariaLabel="Agent role"
                options={ROLE_OPTIONS}
                value={role}
                onChange={setRole}
                className="w-full justify-between"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs text-white/70">
                Body shape
              </span>
              <div className="grid grid-cols-4 gap-2">
                {examples.map((ex) => {
                  const selected = ex.id === shapeId;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      aria-label={ex.name}
                      aria-pressed={selected}
                      onClick={() => setShapeId(ex.id)}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border p-2 transition-colors ${
                        selected
                          ? "border-white/40 bg-white/[0.2]"
                          : "border-white/12 bg-white/[0.05] hover:bg-white/[0.1]"
                      }`}
                    >
                      <BotAvatar
                        definition={ex}
                        color={color}
                        eyeColor={eyeColor}
                        size={36}
                        still
                        label=""
                      />
                      <span className="max-w-full truncate text-[10px] text-white/80">
                        {ex.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="mb-1.5 block text-xs text-white/70">
                  Body colour
                </span>
                <div className="flex items-center gap-1.5">
                  {COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      aria-label={`Color ${sw}`}
                      aria-pressed={color === sw}
                      onClick={() => setColor(sw)}
                      className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                        color === sw
                          ? "scale-110 border-white"
                          : "border-white/25"
                      }`}
                      style={{ backgroundColor: sw }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs text-white/70">
                  Eyes
                </span>
                <div className="flex items-center gap-1.5">
                  {EYE_SWATCHES.map((ew) => (
                    <button
                      key={ew}
                      type="button"
                      aria-label={`Eye color ${ew}`}
                      aria-pressed={eyeColor === ew}
                      onClick={() => setEyeColor(ew)}
                      className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                        eyeColor === ew
                          ? "scale-110 border-white"
                          : "border-white/25"
                      }`}
                      style={{ backgroundColor: ew }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/14 bg-white/[0.06] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-white">Happy mood</div>
                <div className="text-[11px] text-white/55">
                  Default facial expression when idle
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Happy mood"
                aria-checked={preferredMood === "happy"}
                onClick={() =>
                  setPreferredMood((m) => (m === "happy" ? "neutral" : "happy"))
                }
                className={`glass-hit-target cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  preferredMood === "happy"
                    ? "bg-sky-500 text-white"
                    : "bg-white/10 text-white/70"
                }`}
              >
                {preferredMood === "happy" ? "On" : "Off"}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="glass-hit-target cursor-pointer rounded-full border border-white/18 bg-white/[0.08] px-4 py-1.5 text-xs font-medium text-white hover:bg-white/[0.16]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="glass-hit-target cursor-pointer rounded-full bg-sky-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-400"
              >
                {replaceBotId ? "Replace & Create" : "Create Agent"}
              </button>
            </div>
          </form>
        )}
      </GlassSurface>
    </div>
  );
}
