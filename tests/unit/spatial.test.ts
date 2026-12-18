import { describe, expect, it } from "vitest";
import {
  clampTilt,
  DEPTH,
  resolveLayoutTier,
} from "@/features/spatial/lib/spatial-math";

describe("spatial-math", () => {
  it("resolves layout tiers across all required responsive viewports", () => {
    expect(resolveLayoutTier(1440, 900)).toBe("spatial");
    expect(resolveLayoutTier(1280, 800)).toBe("spatial");
    expect(resolveLayoutTier(1024, 768)).toBe("spatial");
    expect(resolveLayoutTier(820, 1180)).toBe("tablet");
    expect(resolveLayoutTier(390, 844)).toBe("mobile");
    expect(resolveLayoutTier(360, 800)).toBe("mobile");
  });

  it("clamps tilt angles safely and handles non-finite inputs", () => {
    expect(clampTilt(12, 4.5)).toBe(4.5);
    expect(clampTilt(-12, 4.5)).toBe(-4.5);
    expect(clampTilt(2.2, 4.5)).toBe(2.2);
    expect(clampTilt(Number.NaN, 4.5)).toBe(0);
  });

  it("defines distinct depth layers from room to foreground", () => {
    expect(DEPTH.room).toBeLessThan(DEPTH.window);
    expect(DEPTH.window).toBe(0);
    expect(DEPTH.messages).toBeGreaterThan(DEPTH.window);
    expect(DEPTH.leftRail).toBeGreaterThan(DEPTH.messages);
  });
});
