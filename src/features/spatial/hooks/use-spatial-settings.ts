"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ROOM_BACKGROUNDS,
  type RoomId,
} from "@/features/spatial/lib/spatial-math";

export interface SpatialSettings {
  room: RoomId;
  depthScale: number;
  parallaxEnabled: boolean;
}

const DEFAULT_SPATIAL_SETTINGS: SpatialSettings = {
  room: "quiet-studio",
  depthScale: 1,
  parallaxEnabled: true,
};

const STORAGE_KEY_PREFIX = "nudge:spatial:settings:v1:";

function isValidRoom(value: unknown): value is RoomId {
  return ROOM_BACKGROUNDS.some((r) => r.id === value);
}

export function useSpatialSettings(userScope = "local-user") {
  const storageKey = `${STORAGE_KEY_PREFIX}${userScope}`;
  const [settings, setSettings] = useState<SpatialSettings>(
    DEFAULT_SPATIAL_SETTINGS,
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        setSettings(DEFAULT_SPATIAL_SETTINGS);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<SpatialSettings>;
      setSettings({
        room: isValidRoom(parsed.room)
          ? parsed.room
          : DEFAULT_SPATIAL_SETTINGS.room,
        depthScale:
          typeof parsed.depthScale === "number" &&
          Number.isFinite(parsed.depthScale)
            ? Math.max(0, Math.min(1.5, parsed.depthScale))
            : DEFAULT_SPATIAL_SETTINGS.depthScale,
        parallaxEnabled:
          typeof parsed.parallaxEnabled === "boolean"
            ? parsed.parallaxEnabled
            : DEFAULT_SPATIAL_SETTINGS.parallaxEnabled,
      });
    } catch {
      setSettings(DEFAULT_SPATIAL_SETTINGS);
    }
  }, [storageKey]);

  const updateSettings = useCallback(
    (patch: Partial<SpatialSettings>) => {
      setSettings((prev) => {
        const next: SpatialSettings = {
          room: isValidRoom(patch.room) ? patch.room : prev.room,
          depthScale:
            typeof patch.depthScale === "number" &&
            Number.isFinite(patch.depthScale)
              ? Math.max(0, Math.min(1.5, patch.depthScale))
              : prev.depthScale,
          parallaxEnabled:
            typeof patch.parallaxEnabled === "boolean"
              ? patch.parallaxEnabled
              : prev.parallaxEnabled,
        };
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota or private browsing errors
        }
        return next;
      });
    },
    [storageKey],
  );

  return { settings, updateSettings };
}
