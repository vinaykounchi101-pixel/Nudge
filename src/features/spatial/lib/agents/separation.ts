import type { CrewBounds, CrewPoint, CrewRect } from "./types";

export const DEFAULT_SAFE_WAYPOINTS: ReadonlyArray<CrewPoint> = [
  { x: 0.0, y: 1.0 },
  { x: 1.0, y: 1.0 },
  { x: 0.0, y: 0.0 },
  { x: 1.0, y: 0.0 },
  { x: 0.25, y: 1.0 },
  { x: 0.75, y: 1.0 },
  { x: 0.25, y: 0.0 },
  { x: 0.75, y: 0.0 },
  { x: 0.0, y: 0.5 },
  { x: 1.0, y: 0.5 },
];

function pointRectDistance(
  px: number,
  py: number,
  size: number,
  r: CrewRect,
  pad = 8,
): number {
  const rx1 = r.x - pad;
  const ry1 = r.y - pad;
  const rx2 = r.x + r.width + pad;
  const ry2 = r.y + r.height + pad;
  const bx2 = px + size;
  const by2 = py + size;

  const overlapX = Math.max(0, Math.min(bx2, rx2) - Math.max(px, rx1));
  const overlapY = Math.max(0, Math.min(by2, ry2) - Math.max(py, ry1));
  if (overlapX > 0 && overlapY > 0) return -overlapX * overlapY;

  const dx = px > rx2 ? px - rx2 : bx2 < rx1 ? rx1 - bx2 : 0;
  const dy = py > ry2 ? py - ry2 : by2 < ry1 ? ry1 - by2 : 0;
  return Math.hypot(dx, dy);
}

export function clampToBounds(pt: CrewPoint, bounds: CrewBounds): CrewPoint {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, pt.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, pt.y)),
  };
}

export function waypointToBounds(
  normalized: CrewPoint,
  bounds: CrewBounds,
): CrewPoint {
  return clampToBounds(
    {
      x: bounds.minX + normalized.x * (bounds.maxX - bounds.minX),
      y: bounds.minY + normalized.y * (bounds.maxY - bounds.minY),
    },
    bounds,
  );
}

export function pickSafeWaypoint(
  bounds: CrewBounds,
  avoidRects: ReadonlyArray<CrewRect>,
  seedIndex: number,
  botSize = 64,
): CrewPoint {
  const candidates = DEFAULT_SAFE_WAYPOINTS.map((wp) =>
    waypointToBounds(wp, bounds),
  );
  if (avoidRects.length === 0) {
    return candidates[Math.abs(seedIndex) % candidates.length]!;
  }

  const clearCandidates: CrewPoint[] = [];
  let bestCandidate = candidates[0]!;
  let bestScore = -Infinity;

  for (const pt of candidates) {
    let minDist = Infinity;
    for (const r of avoidRects) {
      const d = pointRectDistance(pt.x, pt.y, botSize, r, 8);
      if (d < minDist) minDist = d;
    }
    if (minDist >= 0) {
      clearCandidates.push(pt);
    }
    if (minDist > bestScore) {
      bestScore = minDist;
      bestCandidate = pt;
    }
  }

  if (clearCandidates.length > 0) {
    return clearCandidates[Math.abs(seedIndex) % clearCandidates.length]!;
  }
  return bestCandidate;
}

export function applySeparation(
  items: ReadonlyArray<{ id: string; x: number; y: number }>,
  minDistance: number,
  bounds: CrewBounds,
  pinnedIds?: ReadonlySet<string>,
): Record<string, CrewPoint> {
  const pts = items.map((item) =>
    clampToBounds({ x: item.x, y: item.y }, bounds),
  );

  for (let pass = 0; pass < 10; pass++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const pi = pts[i]!;
        const pj = pts[j]!;
        let dx = pj.x - pi.x;
        let dy = pj.y - pi.y;
        let dist = Math.hypot(dx, dy);

        if (dist >= minDistance) continue;

        if (dist < 0.001) {
          const angle = (i + 1) * 1.9 + j * 0.7;
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          dist = 1;
        }

        const overlap = minDistance - dist + 0.5;
        const ux = dx / dist;
        const uy = dy / dist;

        const pinI = pinnedIds?.has(items[i]!.id) ?? false;
        const pinJ = pinnedIds?.has(items[j]!.id) ?? false;

        if (pinI && pinJ) continue;
        if (pinI) {
          pts[j] = clampToBounds(
            { x: pj.x + ux * overlap, y: pj.y + uy * overlap },
            bounds,
          );
        } else if (pinJ) {
          pts[i] = clampToBounds(
            { x: pi.x - ux * overlap, y: pi.y - uy * overlap },
            bounds,
          );
        } else {
          const half = overlap / 2;
          pts[i] = clampToBounds(
            { x: pi.x - ux * half, y: pi.y - uy * half },
            bounds,
          );
          pts[j] = clampToBounds(
            { x: pj.x + ux * half, y: pj.y + uy * half },
            bounds,
          );
        }
        moved = true;
      }
    }
    if (!moved) break;
  }

  const result: Record<string, CrewPoint> = {};
  for (let i = 0; i < items.length; i++) {
    result[items[i]!.id] = pts[i]!;
  }
  return result;
}

export function computeFacingYaw(dx: number, dy: number): number {
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return 0;
  const raw = Math.atan2(dx, Math.max(40, Math.abs(dy) + 60));
  return Math.max(-0.55, Math.min(0.55, raw));
}

export function computeLookAt(
  from: CrewPoint,
  to: CrewPoint,
): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1) return { x: 0, y: 0 };
  const scale = Math.min(1, mag / 180);
  return {
    x: Math.max(-1, Math.min(1, (dx / mag) * scale)),
    y: Math.max(-1, Math.min(1, (dy / mag) * scale)),
  };
}
