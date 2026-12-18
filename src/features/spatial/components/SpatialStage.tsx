"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { LayoutTier } from "@/features/spatial/lib/spatial-math";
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
    const root = rootRef.current;
    if (!root) return;

    const backdrop = root.querySelector<HTMLElement>(".spatial-env-backdrop");
    const planes = Array.from(
      root.querySelectorAll<HTMLElement>("[data-depth-plane='true']"),
    ).map((el) => ({
      el,
      factor: Number(el.dataset.depthFactor ?? "0"),
      baseZ: Number(el.dataset.baseZ ?? "0"),
      rotY: Number(el.dataset.rotateY ?? "0"),
    }));

    const resetTransforms = () => {
      if (backdrop) {
        backdrop.style.transform = "translate3d(0px, 0px, 0) scale(1.05)";
      }
      for (const p of planes) {
        const rot = p.rotY !== 0 ? ` rotateY(${p.rotY}deg)` : "";
        p.el.style.transform = `translate3d(0px, 0px, ${p.baseZ}px)${rot}`;
      }
    };

    if (!activeParallax) {
      resetTransforms();
      return;
    }

    const maxBgShiftPx = 14 * Math.min(depthScale, 1.5);
    const maxPlaneShiftPx = 10 * Math.min(depthScale, 1.5);

    let pendingNx = 0;
    let pendingNy = 0;
    let rafId: number | null = null;

    const applyFrame = () => {
      rafId = null;
      const bgX = -pendingNx * 2 * maxBgShiftPx;
      const bgY = -pendingNy * 2 * maxBgShiftPx;

      if (backdrop) {
        backdrop.style.transform = `translate3d(${bgX.toFixed(1)}px, ${bgY.toFixed(1)}px, 0) scale(1.05)`;
      }

      for (const p of planes) {
        const px = pendingNx * 2 * maxPlaneShiftPx * p.factor;
        const py = pendingNy * 2 * maxPlaneShiftPx * p.factor;
        const rot = p.rotY !== 0 ? ` rotateY(${p.rotY}deg)` : "";
        p.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${p.baseZ}px)${rot}`;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      pendingNx = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
      pendingNy = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    const handlePointerLeave = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      resetTransforms();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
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
