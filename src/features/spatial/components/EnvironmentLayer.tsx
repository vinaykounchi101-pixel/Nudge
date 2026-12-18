"use client";

import { useState } from "react";
import {
  ROOM_BACKGROUNDS,
  type RoomId,
} from "@/features/spatial/lib/spatial-math";

interface EnvironmentLayerProps {
  room: RoomId;
}

export function EnvironmentLayer({ room }: EnvironmentLayerProps) {
  const [imageError, setImageError] = useState<string | null>(null);
  const currentRoom =
    ROOM_BACKGROUNDS.find((r) => r.id === room) ?? ROOM_BACKGROUNDS[0]!;
  const hasFailed = imageError === currentRoom.id;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0c0e]"
    >
      {!hasFailed && (
        <picture>
          <source srcSet={currentRoom.avifSrc} type="image/avif" />
          <img
            src={currentRoom.webpSrc}
            alt=""
            fetchPriority="high"
            onError={() => setImageError(currentRoom.id)}
            className="h-full w-full scale-[1.03] object-cover object-center opacity-75 transition-opacity duration-500"
          />
        </picture>
      )}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: currentRoom.ambientGlow }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(11,12,14,0.12) 0%, rgba(11,12,14,0.58) 100%)",
        }}
      />
    </div>
  );
}
