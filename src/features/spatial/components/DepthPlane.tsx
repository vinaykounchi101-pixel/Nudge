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

  return (
    <div
      className={cn(className)}
      style={{
        ...style,
        transform:
          isSpatial && (zPx !== 0 || rotY !== 0)
            ? `translateZ(${zPx}px) rotateY(${rotY}deg)`
            : undefined,
        transformStyle: isSpatial ? "preserve-3d" : undefined,
      }}
    >
      {children}
    </div>
  );
}
