"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  mountAvatar,
  type AvatarOptions,
  type MountedAvatar,
} from "open-bot-avatar/dom";
import { fluffy } from "open-bot-avatar/materials/fluffy";

export type BotAvatarProps = Omit<AvatarOptions, "material"> & {
  size?: number;
  className?: string;
};

/**
 * React client wrapper for open-bot-avatar using the WebGL2 `fluffy` material.
 * Mounts inside useEffect, updates declaratively via explicit option deps, and
 * destroys on unmount (falling back cleanly without WebGL2 or in jsdom).
 */
export function BotAvatar({
  definition,
  color,
  eyeColor,
  depth = 6,
  state = "idle",
  mood = "neutral",
  followPointer = false,
  lookAt = null,
  holdGaze = false,
  view,
  reducedMotion = "system",
  still = false,
  renderer = "canvas",
  label,
  size = 64,
  className = "",
}: BotAvatarProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<MountedAvatar | null>(null);

  const lookAtX = lookAt ? lookAt.x : null;
  const lookAtY = lookAt ? lookAt.y : null;
  const viewYaw = view?.yaw ?? 0;
  const viewPitch = view?.pitch ?? 0;

  const opts = useMemo<AvatarOptions>(
    () => ({
      definition,
      color,
      eyeColor,
      material: fluffy,
      depth,
      state,
      mood,
      followPointer,
      lookAt:
        lookAtX !== null && lookAtY !== null
          ? { x: lookAtX, y: lookAtY }
          : null,
      holdGaze,
      view: { yaw: viewYaw, pitch: viewPitch },
      reducedMotion,
      still,
      renderer,
      label,
    }),
    [
      definition,
      color,
      eyeColor,
      depth,
      state,
      mood,
      followPointer,
      lookAtX,
      lookAtY,
      holdGaze,
      viewYaw,
      viewPitch,
      reducedMotion,
      still,
      renderer,
      label,
    ],
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    try {
      if (!avatarRef.current) {
        avatarRef.current = mountAvatar(el, opts);
      } else {
        avatarRef.current.update(opts);
      }
    } catch {
      // Safe fallback in environments without Canvas/WebGL2 (e.g. jsdom)
    }
  }, [opts]);

  useEffect(() => {
    return () => {
      try {
        avatarRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      avatarRef.current = null;
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={`shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
