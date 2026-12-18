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

    if (!activeParallax) {
      el.style.setProperty("--spatial-rx", "0deg");
      el.style.setProperty("--spatial-ry", "0deg");
      el.style.setProperty("--spatial-gx", "50%");
      el.style.setProperty("--spatial-gy", "20%");
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let velX = 0;
    let velY = 0;
    let rafId: number | null = null;

    const stiffness = 0.14;
    const damping = 0.78;
    const maxDeg = 4.2 * Math.min(depthScale, 1.5);

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      velX = (velX + dx * stiffness) * damping;
      velY = (velY + dy * stiffness) * damping;
      currentX += velX;
      currentY += velY;

      const rx = clampTilt(-currentY * maxDeg * 2, maxDeg);
      const ry = clampTilt(currentX * maxDeg * 2, maxDeg);

      el.style.setProperty("--spatial-rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--spatial-ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty(
        "--spatial-gx",
        `${((currentX + 0.5) * 100).toFixed(1)}%`,
      );
      el.style.setProperty(
        "--spatial-gy",
        `${((currentY + 0.5) * 100).toFixed(1)}%`,
      );

      if (
        Math.abs(dx) > 0.0008 ||
        Math.abs(dy) > 0.0008 ||
        Math.abs(velX) > 0.0008 ||
        Math.abs(velY) > 0.0008
      ) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      targetX = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
      targetY = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
      schedule();
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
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
