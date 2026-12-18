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
  const frameRef = useRef<number | null>(null);

  const activeParallax =
    tier === "spatial" && !reducedMotion && parallaxEnabled && depthScale > 0;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    if (!activeParallax) {
      el.style.setProperty("--spatial-rx", "0deg");
      el.style.setProperty("--spatial-ry", "0deg");
      el.style.setProperty("--spatial-gx", "50%");
      el.style.setProperty("--spatial-gy", "20%");
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = requestAnimationFrame(() => {
        const nx = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
        const ny = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
        const maxDeg = 3.6 * Math.min(depthScale, 1.5);
        const rx = clampTilt(-ny * maxDeg * 2, maxDeg);
        const ry = clampTilt(nx * maxDeg * 2, maxDeg);
        el.style.setProperty("--spatial-rx", `${rx.toFixed(2)}deg`);
        el.style.setProperty("--spatial-ry", `${ry.toFixed(2)}deg`);
        el.style.setProperty(
          "--spatial-gx",
          `${((nx + 0.5) * 100).toFixed(1)}%`,
        );
        el.style.setProperty(
          "--spatial-gy",
          `${((ny + 0.5) * 100).toFixed(1)}%`,
        );
      });
    };

    const handlePointerLeave = () => {
      el.style.setProperty("--spatial-rx", "0deg");
      el.style.setProperty("--spatial-ry", "0deg");
      el.style.setProperty("--spatial-gx", "50%");
      el.style.setProperty("--spatial-gy", "20%");
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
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
