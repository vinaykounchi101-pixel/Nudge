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
import { AgentCrewLayer } from "@/features/spatial/components/agents/AgentCrewLayer";
import { AgentCrewProvider } from "@/features/spatial/components/agents/AgentCrewProvider";
import { useLayoutTier } from "@/features/spatial/hooks/use-layout-tier";
import { useSpatialSettings } from "@/features/spatial/hooks/use-spatial-settings";

type MobilePane = "tasks" | "assistant";

const MOBILE_PANE_OPTIONS: readonly SegmentedOption<MobilePane>[] = [
  { value: "tasks", label: "Tasks" },
  { value: "assistant", label: "Assistant" },
];

export function SpatialWorkspace() {
  const { tier, reducedMotion, viewportWidth, viewportHeight } = useLayoutTier();
  const { settings, updateSettings } = useSpatialSettings();
  const [activeView, setActiveView] = useState<SpatialTaskView>("today");
  const [mobilePane, setMobilePane] = useState<MobilePane>("tasks");

  const isSpatial = tier === "spatial";

  return (
    <AgentCrewProvider
      tier={tier}
      viewportWidth={viewportWidth}
      viewportHeight={viewportHeight}
      reducedMotion={reducedMotion}
    >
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

      <main
        className={
          isSpatial
            ? "mx-auto flex min-h-dvh w-full max-w-[1340px] flex-col justify-center px-4 pt-16 pb-5 sm:px-6"
            : "mx-auto flex h-dvh w-full max-w-[760px] flex-col px-3 pt-16 pb-4 sm:px-6 sm:pt-18 sm:pb-6"
        }
      >
        {isSpatial ? (
          <div className="grid h-[min(700px,calc(100dvh-6rem))] grid-cols-[54px_minmax(0,0.96fr)_minmax(400px,1.04fr)] items-stretch gap-6">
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
              className="flex min-h-0 flex-col"
            >
              <SpatialTaskPanel activeView={activeView} />
            </DepthPlane>

            <DepthPlane
              layer="messages"
              depthScale={settings.depthScale}
              tier={tier}
              reducedMotion={reducedMotion}
              rotateYDeg={-8}
              className="flex min-h-0 flex-col pb-3"
            >
              <SpatialChatWindow
                tier={tier}
                depthScale={settings.depthScale}
                reducedMotion={reducedMotion}
              />
            </DepthPlane>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 pb-20 sm:gap-4 sm:pb-24">
            <div className="flex shrink-0 justify-center">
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
    <AgentCrewLayer />
    </AgentCrewProvider>
  );
}
