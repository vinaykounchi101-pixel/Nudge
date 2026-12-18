export const DEPTH = {
  room: -320,
  floorGlow: -150,
  window: 0,
  sideRail: 16,
  messages: 28,
  grabber: 44,
  leftRail: 60,
  dock: 72,
  foreground: 120,
} as const;

export type DepthLayer = keyof typeof DEPTH;
export type LayoutTier = "spatial" | "tablet" | "mobile";
export type RoomId = "quiet-studio" | "luxury-salon" | "concrete-loft";

export interface RoomBackgroundOption {
  id: RoomId;
  label: string;
  avifSrc: string;
  webpSrc: string;
  ambientGlow: string;
}

export const ROOM_BACKGROUNDS: readonly RoomBackgroundOption[] = [
  {
    id: "quiet-studio",
    label: "Quiet Studio",
    avifSrc: "/spatial/backgrounds/quiet-studio.avif",
    webpSrc: "/spatial/backgrounds/quiet-studio.webp",
    ambientGlow:
      "radial-gradient(ellipse 65% 45% at 50% 85%, rgba(214, 170, 110, 0.28), transparent 72%)",
  },
  {
    id: "luxury-salon",
    label: "Warm Salon",
    avifSrc: "/spatial/backgrounds/luxury-salon.avif",
    webpSrc: "/spatial/backgrounds/luxury-salon.webp",
    ambientGlow:
      "radial-gradient(ellipse 65% 45% at 50% 85%, rgba(235, 185, 120, 0.26), transparent 72%)",
  },
  {
    id: "concrete-loft",
    label: "Concrete Loft",
    avifSrc: "/spatial/backgrounds/concrete-loft.avif",
    webpSrc: "/spatial/backgrounds/concrete-loft.webp",
    ambientGlow:
      "radial-gradient(ellipse 65% 45% at 50% 85%, rgba(96, 165, 250, 0.24), transparent 72%)",
  },
] as const;

export function clampTilt(value: number, maxDeg = 4.5): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-maxDeg, Math.min(maxDeg, value));
}

export function resolveLayoutTier(width: number, height: number): LayoutTier {
  if (width < 768) {
    return "mobile";
  }
  const aspect = height > 0 ? width / height : 1.33;
  if (width >= 1024 && aspect >= 1.15) {
    return "spatial";
  }
  return "tablet";
}
