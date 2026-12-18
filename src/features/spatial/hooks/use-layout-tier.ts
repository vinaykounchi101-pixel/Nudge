"use client";

import { useEffect, useState } from "react";
import {
  resolveLayoutTier,
  type LayoutTier,
} from "@/features/spatial/lib/spatial-math";

export function useLayoutTier(): {
  tier: LayoutTier;
  reducedMotion: boolean;
  viewportWidth: number;
  viewportHeight: number;
} {
  const [tier, setTier] = useState<LayoutTier>("spatial");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const [viewportHeight, setViewportHeight] = useState(900);

  useEffect(() => {
    const updateTier = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
      setTier(resolveLayoutTier(window.innerWidth, window.innerHeight));
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setReducedMotion(motionQuery.matches);
    };

    updateTier();
    updateMotion();

    window.addEventListener("resize", updateTier);
    motionQuery.addEventListener("change", updateMotion);

    return () => {
      window.removeEventListener("resize", updateTier);
      motionQuery.removeEventListener("change", updateMotion);
    };
  }, []);

  return { tier, reducedMotion, viewportWidth, viewportHeight };
}
