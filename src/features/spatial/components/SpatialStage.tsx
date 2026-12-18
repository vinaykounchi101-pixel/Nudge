"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  clampTilt,
  type LayoutTier,
} from "@/features/spatial/lib/spatial-math";
import { cn } from "@/lib/utils";

interface SpatialStageProps {
  tier: LayoutTier;
  reducedMotion: boolean;
  parallaxEnabled: boolean;
  depthScale: number;
  className?: string;
  children: ReactNode;
}

export function SpatialStage({
  tier,
  reducedMotion,
  parallaxEnabled,
  depthScale,
  className,
  children,
}: SpatialStageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeParallax =
    tier === "spatial" && !reducedMotion && parallaxEnabled && depthScale > 0;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const resetParallax = () => {
      el.style.setProperty("--spatial-rx", "0deg");
      el.style.setProperty("--spatial-ry", "0deg");
      el.style.setProperty("--spatial-bg-x", "0px");
      el.style.setProperty("--spatial-bg-y", "0px");
    };

    if (!activeParallax) {
      resetParallax();
      return;
    }

    const maxDeg = 3.8 * Math.min(depthScale, 1.5);
    const maxBgShiftPx = 18 * Math.min(depthScale, 1.5);

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      const nx = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
      const ny = event.clientY / Math.max(window.innerHeight, 1) - 0.5;

      const rx = clampTilt(-ny * maxDeg * 2, maxDeg);
      const ry = clampTilt(nx * maxDeg * 2, maxDeg);
      const bgX = -nx * 2 * maxBgShiftPx;
      const bgY = -ny * 2 * maxBgShiftPx;

      el.style.setProperty("--spatial-rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--spatial-ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--spatial-bg-x", `${bgX.toFixed(1)}px`);
      el.style.setProperty("--spatial-bg-y", `${bgY.toFixed(1)}px`);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", resetParallax);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", resetParallax);
    };
  }, [activeParallax, depthScale]);

  return (
    <div
      ref={rootRef}
      data-tier={tier}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      data-parallax={activeParallax ? "true" : "false"}
      className={cn("nudge-spatial spatial-stage-viewport", className)}
    >
      <div className="spatial-stage-rig min-h-dvh w-full">{children}</div>
    </div>
  );
}
