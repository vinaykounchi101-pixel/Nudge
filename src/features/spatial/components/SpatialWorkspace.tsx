"use client";

import { useState } from "react";
import { DepthPlane } from "@/features/spatial/components/DepthPlane";
import { EnvironmentLayer } from "@/features/spatial/components/EnvironmentLayer";
import {
  GlassSegmented,
  type SegmentedOption,
} from "@/features/spatial/components/LiquidGlass";
import {
  MenuRail,
  type SpatialTaskView,
} from "@/features/spatial/components/MenuRail";
import { SpatialChatWindow } from "@/features/spatial/components/SpatialChatWindow";
import { SpatialHudBar } from "@/features/spatial/components/SpatialHudBar";
import { SpatialStage } from "@/features/spatial/components/SpatialStage";
import { SpatialTaskPanel } from "@/features/spatial/components/SpatialTaskPanel";
import { useLayoutTier } from "@/features/spatial/hooks/use-layout-tier";
import { useSpatialSettings } from "@/features/spatial/hooks/use-spatial-settings";

type MobilePane = "tasks" | "assistant";

const MOBILE_PANE_OPTIONS: readonly SegmentedOption<MobilePane>[] = [
  { value: "tasks", label: "Tasks" },
  { value: "assistant", label: "Assistant" },
];

export function SpatialWorkspace() {
  const { tier, reducedMotion } = useLayoutTier();
  const { settings, updateSettings } = useSpatialSettings();
  const [activeView, setActiveView] = useState<SpatialTaskView>("today");
  const [mobilePane, setMobilePane] = useState<MobilePane>("tasks");

  const isSpatial = tier === "spatial";

  return (
    <SpatialStage
      tier={tier}
      reducedMotion={reducedMotion}
      parallaxEnabled={settings.parallaxEnabled}
      depthScale={settings.depthScale}
    >
      <EnvironmentLayer room={settings.room} />

      <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-3 py-3 sm:px-6 sm:py-5">
        <header className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-sky-500/25 text-sm font-bold text-sky-200 ring-1 ring-sky-400/40">
              N
            </span>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-white sm:text-base">
                Nudge Spatial
              </h1>
              <p className="hidden text-[11px] text-white/60 sm:block">
                Capture · Clarify · Plan · Do · Review
              </p>
            </div>
          </div>

          <SpatialHudBar
            settings={settings}
            onUpdateSettings={updateSettings}
            tier={tier}
            reducedMotion={reducedMotion}
          />
        </header>

        {!isSpatial && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <MenuRail
              activeView={activeView}
              onSelectView={setActiveView}
              orientation="horizontal"
            />
            <GlassSegmented
              options={MOBILE_PANE_OPTIONS}
              value={mobilePane}
              onChange={setMobilePane}
              ariaLabel="Switch between Tasks and Assistant"
            />
          </div>
        )}

        <main className="flex min-h-0 flex-1 flex-col">
          {isSpatial ? (
            <div className="grid h-[calc(100dvh-6.25rem)] grid-cols-[84px_minmax(0,1.25fr)_minmax(320px,0.95fr)] items-stretch gap-4">
              <DepthPlane
                layer="leftRail"
                depthScale={settings.depthScale}
                tier={tier}
                reducedMotion={reducedMotion}
                className="flex items-center"
              >
                <MenuRail
                  activeView={activeView}
                  onSelectView={setActiveView}
                  orientation="vertical"
                />
              </DepthPlane>

              <DepthPlane
                layer="window"
                depthScale={settings.depthScale}
                tier={tier}
                reducedMotion={reducedMotion}
                className="min-h-0"
              >
                <SpatialTaskPanel activeView={activeView} />
              </DepthPlane>

              <DepthPlane
                layer="messages"
                depthScale={settings.depthScale}
                tier={tier}
                reducedMotion={reducedMotion}
                rotateYDeg={-4}
                className="min-h-0"
              >
                <SpatialChatWindow />
              </DepthPlane>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              {mobilePane === "tasks" ? (
                <SpatialTaskPanel activeView={activeView} />
              ) : (
                <SpatialChatWindow />
              )}
            </div>
          )}
        </main>
      </div>
    </SpatialStage>
  );
}
