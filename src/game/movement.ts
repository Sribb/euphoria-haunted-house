import type { Rect } from "./room";
import type { Blocker } from "./player";

export const RADIUS = 0.28;

export type Bounds = { x0: number; x1: number; z0: number; z1: number };

function hit(x: number, z: number, walk: Bounds, colliders: Rect[], blockers: Blocker[]): boolean {
  if (x < walk.x0 || x > walk.x1 || z < walk.z0 || z > walk.z1) return true;
  if (colliders.some((r) => x > r.x0 - RADIUS && x < r.x1 + RADIUS && z > r.z0 - RADIUS && z < r.z1 + RADIUS))
    return true;
  if (blockers.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + RADIUS)) return true;
  return false;
}

export function resolveMovement(
  pos: { x: number; z: number },
  vel: { x: number; z: number },
  dt: number,
  walk: Bounds,
  colliders: Rect[],
  blockers: Blocker[]
): { x: number; z: number; blockedX: boolean; blockedZ: boolean } {
  let { x, z } = pos;
  let blockedX = false;
  let blockedZ = false;

  const nx = x + vel.x * dt;
  if (!hit(nx, z, walk, colliders, blockers)) {
    x = nx;
  } else {
    blockedX = true;
  }

  const nz = z + vel.z * dt;
  if (!hit(x, nz, walk, colliders, blockers)) {
    z = nz;
  } else {
    blockedZ = true;
  }

  return { x, z, blockedX, blockedZ };
}
