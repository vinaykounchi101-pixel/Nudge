"use client";

import type { ReactNode } from "react";
import type { LayoutTier } from "@/features/spatial/lib/spatial-math";
import { cn } from "@/lib/utils";

interface SpatialStageProps {
  tier: LayoutTier;
  reducedMotion: boolean;
  className?: string;
  children: ReactNode;
}

export function SpatialStage({
  tier,
  reducedMotion,
  className,
  children,
}: SpatialStageProps) {
  return (
    <div
      data-tier={tier}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      className={cn("nudge-spatial spatial-stage-viewport", className)}
    >
      <div className="spatial-stage-rig min-h-dvh w-full">{children}</div>
    </div>
  );
}
