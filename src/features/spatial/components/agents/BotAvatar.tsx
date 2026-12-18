"use client";

import { useId } from "react";
import type { AgentMood, AgentState } from "@/features/spatial/lib/agents/types";
import { cn } from "@/lib/utils";

export interface BotShapePreset {
  id: string;
  name: string;
}

export const BOT_SHAPES: readonly BotShapePreset[] = [
  { id: "lightbulb", name: "Bulb" },
  { id: "controller", name: "Pad" },
  { id: "barbell", name: "Bell" },
  { id: "mug", name: "Mug" },
  { id: "chat", name: "Bubble" },
  { id: "sprout", name: "Sprout" },
  { id: "watering-can", name: "Can" },
] as const;

export function getBotShapePreset(shapeId: string): BotShapePreset {
  return BOT_SHAPES.find((s) => s.id === shapeId) ?? BOT_SHAPES[0]!;
}

interface BotAvatarProps {
  shapeId: string;
  color: string;
  eyeColor?: string;
  state?: AgentState;
  mood?: AgentMood;
  lookAt?: { x: number; y: number } | null;
  yaw?: number;
  reducedMotion?: boolean;
  still?: boolean;
  size?: number;
  label?: string;
  className?: string;
}

function renderSilhouette(shapeId: string, fillUrl: string) {
  switch (shapeId) {
    case "controller":
      return (
        <path
          d="M17 24c0-6 4.5-10 10-10h10c5.5 0 10 4 10 10l2.5 14c1 5.5-2.8 10-7.5 10-3 0-5.2-1.8-6.8-4h-6.4c-1.6 2.2-3.8 4-6.8 4-4.7 0-8.5-4.5-7.5-10L17 24Z"
          fill={fillUrl}
        />
      );
    case "barbell":
      return (
        <g fill={fillUrl}>
          <rect x="8" y="20" width="8" height="24" rx="4" />
          <rect x="48" y="20" width="8" height="24" rx="4" />
          <rect x="14" y="20" width="36" height="24" rx="12" />
        </g>
      );
    case "mug":
      return (
        <g fill={fillUrl}>
          <path
            d="M46 25h5a6 6 0 0 1 0 12h-5"
            fill="none"
            stroke={fillUrl}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="14" y="16" width="34" height="34" rx="12" />
        </g>
      );
    case "chat":
      return (
        <path
          d="M12 29c0-9.4 8.6-16 20-16s20 6.6 20 16-8.6 16-20 16c-3.1 0-6-.5-8.6-1.5L14 48l2.5-7.5C13.6 37.6 12 33.5 12 29Z"
          fill={fillUrl}
        />
      );
    case "sprout":
      return (
        <g fill={fillUrl}>
          <path d="M32 16c0-6 6-10 12-9-1 6-5 10-12 9Zm0 0c0-6-6-10-12-9 1 6 5 10 12 9Z" />
          <rect x="15" y="19" width="34" height="31" rx="15" />
        </g>
      );
    case "watering-can":
      return (
        <g fill={fillUrl}>
          <path
            d="M44 26l10-6M16 26c-4 0-6 3-6 7s2 7 6 7"
            fill="none"
            stroke={fillUrl}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect x="16" y="18" width="30" height="31" rx="13" />
        </g>
      );
    case "lightbulb":
    default:
      return (
        <g fill={fillUrl}>
          <path d="M14 28c0-9.9 8.1-18 18-18s18 8.1 18 18c0 6.4-3.4 11.7-8 14.8V47a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5v-4.2C17.4 39.7 14 34.4 14 28Z" />
        </g>
      );
  }
}

export function BotAvatar({
  shapeId,
  color,
  eyeColor = "#151515",
  state = "idle",
  mood = "neutral",
  lookAt = null,
  yaw = 0,
  reducedMotion = false,
  still = false,
  size = 64,
  label,
  className = "",
}: BotAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `bot-grad-${uid}`;
  const sheenId = `bot-sheen-${uid}`;
  const glowId = `bot-glow-${uid}`;

  const eyeOffsetX = lookAt ? Math.max(-2.5, Math.min(2.5, lookAt.x * 2.5)) : 0;
  const eyeOffsetY = lookAt ? Math.max(-2, Math.min(2, lookAt.y * 2)) : 0;
  const tiltDeg = Math.max(-10, Math.min(10, yaw * 14));
  const animate = !still && !reducedMotion;

  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        animate && state === "working" && "animate-bounce",
        className,
      )}
      style={{
        width: size,
        height: size,
        transform:
          tiltDeg !== 0
            ? `perspective(240px) rotateY(${tiltDeg.toFixed(1)}deg)`
            : undefined,
        transition: "transform 160ms ease-out",
      }}
    >
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        className="overflow-visible drop-shadow-[0_10px_14px_rgba(0,0,0,0.42)]"
      >
        <defs>
          <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="32%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor="#090a0d" stopOpacity="0.58" />
          </radialGradient>
          <radialGradient id={gradId + "-base"} cx="40%" cy="32%" r="70%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} />
          </radialGradient>
          <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Base color + 3D spherical shading + fluffy outer rim */}
        <g filter={glowId}>
          {renderSilhouette(shapeId, `url(#${gradId}-base)`)}
          {renderSilhouette(shapeId, `url(#${sheenId})`)}
          {renderSilhouette(shapeId, `url(#${gradId})`)}
        </g>

        {/* Specular top rim */}
        <ellipse
          cx="26"
          cy="20"
          rx="7"
          ry="3"
          fill="rgba(255,255,255,0.34)"
          transform="rotate(-14 26 20)"
        />

        {/* Eyes */}
        <g
          transform={`translate(${eyeOffsetX.toFixed(1)}, ${eyeOffsetY.toFixed(1)})`}
        >
          {mood === "happy" ? (
            <>
              <path
                d="M22.5 31.5c1.2-2.4 3.8-2.4 5 0"
                fill="none"
                stroke={eyeColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M36.5 31.5c1.2-2.4 3.8-2.4 5 0"
                fill="none"
                stroke={eyeColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <ellipse cx="25" cy="30.5" rx="2.6" ry="3.2" fill={eyeColor} />
              <ellipse cx="39" cy="30.5" rx="2.6" ry="3.2" fill={eyeColor} />
              <circle cx="24.2" cy="29.4" r="0.9" fill="rgba(255,255,255,0.85)" />
              <circle cx="38.2" cy="29.4" r="0.9" fill="rgba(255,255,255,0.85)" />
            </>
          )}
        </g>

        {/* Subtle mouth expression */}
        {mood === "happy" ? (
          <path
            d="M28.5 36.2c2 2.2 5 2.2 7 0"
            fill="none"
            stroke={eyeColor}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M29.5 36.8h5"
            fill="none"
            stroke={eyeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        )}
      </svg>
    </div>
  );
}
