"use client";

import { useEffect, useState } from "react";
import {
  resolveLayoutTier,
  type LayoutTier,
} from "@/features/spatial/lib/spatial-math";

export function useLayoutTier(): {
  tier: LayoutTier;
  reducedMotion: boolean;
} {
  const [tier, setTier] = useState<LayoutTier>("spatial");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const updateTier = () => {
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

  return { tier, reducedMotion };
}
