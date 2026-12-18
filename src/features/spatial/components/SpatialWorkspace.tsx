"use client";

import { useState } from "react";
import { DepthPlane } from "@/features/spatial/components/DepthPlane";
import { EnvironmentLayer } from "@/features/spatial/components/EnvironmentLayer";
import {
  GlassPill,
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

      {/* Floating top-left restrained brand pill (no dashboard header bar) */}
      <div className="fixed top-3 left-3 z-40 sm:top-4 sm:left-5">
        <GlassPill
          variant="clear"
          className="inline-flex items-center gap-2 px-3 py-1.5"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-500/30 text-[11px] font-bold text-sky-200">
            N
          </span>
          <h1 className="text-xs font-semibold tracking-tight text-white">
            Nudge Spatial
          </h1>
        </GlassPill>
      </div>

      {/* Floating top-right spatial HUD */}
      <div className="fixed top-3 right-3 z-40 sm:top-4 sm:right-5">
        <SpatialHudBar
          settings={settings}
          onUpdateSettings={updateSettings}
          tier={tier}
          reducedMotion={reducedMotion}
        />
      </div>

      <main className="mx-auto flex min-h-dvh w-full max-w-[1360px] flex-col justify-center px-3 pt-16 pb-4 sm:px-6 sm:pt-16 sm:pb-6">
        {isSpatial ? (
          <div className="grid h-[min(680px,calc(100dvh-6.5rem))] grid-cols-[56px_minmax(0,1.22fr)_minmax(340px,0.98fr)] items-stretch gap-5">
            <DepthPlane
              layer="leftRail"
              depthScale={settings.depthScale}
              tier={tier}
              reducedMotion={reducedMotion}
              className="flex items-center justify-center"
            >
              <MenuRail
                activeView={activeView}
                onSelectView={setActiveView}
                variant="rail"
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
              rotateYDeg={-8}
              className="min-h-0 pb-3"
            >
              <SpatialChatWindow
                tier={tier}
                depthScale={settings.depthScale}
                reducedMotion={reducedMotion}
              />
            </DepthPlane>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 pb-20">
            <div className="flex justify-center">
              <GlassSegmented
                options={MOBILE_PANE_OPTIONS}
                value={mobilePane}
                onChange={setMobilePane}
                ariaLabel="Switch between Tasks and Assistant"
              />
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
              {mobilePane === "tasks" ? (
                <SpatialTaskPanel activeView={activeView} />
              ) : (
                <SpatialChatWindow
                  tier={tier}
                  depthScale={settings.depthScale}
                  reducedMotion={reducedMotion}
                />
              )}
            </div>

            <MenuRail
              activeView={activeView}
              onSelectView={setActiveView}
              variant="dock"
            />
          </div>
        )}
      </main>
    </SpatialStage>
  );
}
