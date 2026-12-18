"use client";

import { ArrowLeft, SlidersHorizontal, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  GlassButton,
  GlassPill,
  GlassSurface,
} from "@/features/spatial/components/LiquidGlass";
import type { SpatialSettings } from "@/features/spatial/hooks/use-spatial-settings";
import {
  ROOM_BACKGROUNDS,
  type LayoutTier,
  type RoomId,
} from "@/features/spatial/lib/spatial-math";

interface SpatialHudBarProps {
  settings: SpatialSettings;
  onUpdateSettings: (patch: Partial<SpatialSettings>) => void;
  tier: LayoutTier;
  reducedMotion: boolean;
}

export function SpatialHudBar({
  settings,
  onUpdateSettings,
  tier,
  reducedMotion,
}: SpatialHudBarProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative flex flex-col items-end gap-2">
      <GlassPill variant="clear" className="flex items-center gap-1.5 p-1.5">
        <Link
          href="/"
          className="glass-hit-target inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/85 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Classic</span>
        </Link>

        <GlassButton
          variant="clear"
          active={open}
          aria-expanded={open}
          aria-label="Toggle spatial environment controls"
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Space</span>
        </GlassButton>
      </GlassPill>

      {open && (
        <GlassSurface
          variant="deep"
          role="dialog"
          aria-label="Spatial environment settings"
          className="w-72 space-y-3 rounded-2xl p-3.5 text-xs shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Spatial Environment
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
              {tier}
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-white/70">Room</p>
            <div className="grid grid-cols-3 gap-1.5">
              {ROOM_BACKGROUNDS.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  aria-pressed={settings.room === room.id}
                  onClick={() => onUpdateSettings({ room: room.id as RoomId })}
                  className={`glass-hit-target rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                    settings.room === room.id
                      ? "border-sky-400/60 bg-sky-500/25 text-white"
                      : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {room.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="spatial-depth-slider"
                className="text-[11px] font-medium text-white/70"
              >
                Depth Scale
              </label>
              <span className="font-mono text-[11px] text-white/85">
                {settings.depthScale.toFixed(1)}x
              </span>
            </div>
            <input
              id="spatial-depth-slider"
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              disabled={reducedMotion}
              value={settings.depthScale}
              onChange={(e) =>
                onUpdateSettings({ depthScale: Number(e.target.value) })
              }
              className="w-full accent-sky-400"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-medium text-white/70">
              Pointer Parallax
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.parallaxEnabled && !reducedMotion}
              disabled={reducedMotion}
              onClick={() =>
                onUpdateSettings({
                  parallaxEnabled: !settings.parallaxEnabled,
                })
              }
              className={`glass-hit-target rounded-full px-3 py-1 text-[11px] font-medium transition ${
                settings.parallaxEnabled && !reducedMotion
                  ? "bg-sky-500/35 text-white"
                  : "bg-white/10 text-white/60"
              }`}
            >
              {reducedMotion
                ? "Reduced Motion"
                : settings.parallaxEnabled
                  ? "On"
                  : "Off"}
            </button>
          </div>
        </GlassSurface>
      )}
    </div>
  );
}
