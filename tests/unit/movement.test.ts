import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { RADIUS, resolveMovement, type Bounds } from "../../src/game/movement";
import type { Rect } from "../../src/game/room";
import type { Blocker } from "../../src/game/player";

describe("Player collision (Requirements 6.1, 6.2, 6.3, 6.4, 6.5)", () => {
  const walk: Bounds = { x0: 0, x1: 8, z0: 0, z1: 8 };
  const colliders: Rect[] = [{ x0: 3, z0: 3, x1: 5, z1: 5 }];
  const blockers: Blocker[] = [{ x: 6.5, z: 6.5, r: 0.55 }];

  function isInsideCollider(p: { x: number; z: number }, rects: Rect[]): boolean {
    return rects.some(
      (r) => p.x > r.x0 - RADIUS && p.x < r.x1 + RADIUS && p.z > r.z0 - RADIUS && p.z < r.z1 + RADIUS
    );
  }

  function isInsideBlocker(p: { x: number; z: number }, bs: Blocker[]): boolean {
    return bs.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < b.r + RADIUS);
  }

  const startArb = fc
    .tuple(
      fc.float({ min: Math.fround(0.3), max: Math.fround(7.7), noNaN: true, noDefaultInfinity: true }),
      fc.float({ min: Math.fround(0.3), max: Math.fround(7.7), noNaN: true, noDefaultInfinity: true })
    )
    .filter(([x, z]) => !isInsideCollider({ x, z }, colliders) && !isInsideBlocker({ x, z }, blockers))
    .map(([x, z]) => ({ x, z }));

  const stepArb = fc.record({
    vx: fc.float({ min: -5, max: 5, noNaN: true, noDefaultInfinity: true }),
    vz: fc.float({ min: -5, max: 5, noNaN: true, noDefaultInfinity: true }),
    dt: fc.float({ min: Math.fround(0.001), max: Math.fround(0.05), noNaN: true, noDefaultInfinity: true }),
  });

  const sequenceArb = fc.tuple(startArb, fc.array(stepArb, { minLength: 1, maxLength: 50 }));

  it("Property 14: stays inside bounds", () => {
    fc.assert(
      fc.property(sequenceArb, ([start, steps]) => {
        let pos = { x: start.x, z: start.z };
        for (const { vx, vz, dt } of steps) {
          pos = resolveMovement(pos, { x: vx, z: vz }, dt, walk, colliders, blockers);
          expect(pos.x).toBeGreaterThanOrEqual(walk.x0);
          expect(pos.x).toBeLessThanOrEqual(walk.x1);
          expect(pos.z).toBeGreaterThanOrEqual(walk.z0);
          expect(pos.z).toBeLessThanOrEqual(walk.z1);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("Property 15: never overlaps collider or blocker", () => {
    fc.assert(
      fc.property(sequenceArb, ([start, steps]) => {
        let pos = { x: start.x, z: start.z };
        for (const { vx, vz, dt } of steps) {
          pos = resolveMovement(pos, { x: vx, z: vz }, dt, walk, colliders, blockers);
          expect(isInsideCollider(pos, colliders)).toBe(false);
          expect(isInsideBlocker(pos, blockers)).toBe(false);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("Property 18 (Requirement 6.3, 6.4): a blocked axis stays put and reports it", () => {
    fc.assert(
      fc.property(sequenceArb, ([start, steps]) => {
        let pos = { x: start.x, z: start.z };
        for (const { vx, vz, dt } of steps) {
          const oldPos = { x: pos.x, z: pos.z };
          const result = resolveMovement(pos, { x: vx, z: vz }, dt, walk, colliders, blockers);
          pos = { x: result.x, z: result.z };

          // If blockedX is true, x should not have moved
          if (result.blockedX) {
            expect(pos.x).toBe(oldPos.x);
          } else if (Math.abs(vx) > 0.001) {
            // If not blocked and velocity is non-zero, x should change by approximately vx * dt
            expect(Math.abs(pos.x - oldPos.x - vx * dt)).toBeLessThan(1e-6);
          }

          // If blockedZ is true, z should not have moved
          if (result.blockedZ) {
            expect(pos.z).toBe(oldPos.z);
          } else if (Math.abs(vz) > 0.001) {
            // If not blocked and velocity is non-zero, z should change by approximately vz * dt
            expect(Math.abs(pos.z - oldPos.z - vz * dt)).toBeLessThan(1e-6);
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});
