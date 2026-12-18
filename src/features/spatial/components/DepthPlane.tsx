"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  DEPTH,
  type DepthLayer,
  type LayoutTier,
} from "@/features/spatial/lib/spatial-math";
import { cn } from "@/lib/utils";

interface DepthPlaneProps {
  layer: DepthLayer;
  depthScale: number;
  tier: LayoutTier;
  reducedMotion: boolean;
  rotateYDeg?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function DepthPlane({
  layer,
  depthScale,
  tier,
  reducedMotion,
  rotateYDeg = 0,
  className,
  style,
  children,
}: DepthPlaneProps) {
  const isSpatial = tier === "spatial" && !reducedMotion;
  const baseZ = DEPTH[layer] >= 0 ? DEPTH[layer] + 12 : DEPTH[layer];
  const zPx = isSpatial ? Math.round(baseZ * depthScale) : 0;
  const rotY = isSpatial ? rotateYDeg : 0;
  const parallaxFactor = isSpatial
    ? Number(Math.max(0.35, zPx / 48).toFixed(2))
    : 0;

  return (
    <div
      data-depth-plane={isSpatial ? "true" : undefined}
      data-depth-factor={isSpatial ? String(parallaxFactor) : undefined}
      data-base-z={isSpatial ? String(zPx) : undefined}
      data-rotate-y={isSpatial && rotY !== 0 ? String(rotY) : undefined}
      className={cn(className)}
      style={{
        ...style,
        transform:
          isSpatial && (zPx !== 0 || rotY !== 0)
            ? `translate3d(0px, 0px, ${zPx}px)${rotY !== 0 ? ` rotateY(${rotY}deg)` : ""}`
            : undefined,
        transformStyle: isSpatial ? "preserve-3d" : undefined,
      }}
    >
      {children}
    </div>
  );
}
