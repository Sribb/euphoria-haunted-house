import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { snapAxis } from "../../src/game/camera";

describe("Camera snap (Requirements 7.1, 7.2, 7.3, 7.4)", () => {
  it("Property 16: snap reconstruction — snapped + remainder / pixelsPerUnit === value", () => {
    fc.assert(
      fc.property(
        fc.record({
          value: fc.float({ min: -100, max: 100, noNaN: true, noDefaultInfinity: true }),
          pixelsPerUnit: fc.float({ min: 0.5, max: 32, noNaN: true, noDefaultInfinity: true }),
        }),
        ({ value, pixelsPerUnit }) => {
          const { snapped, remainder } = snapAxis(value, pixelsPerUnit);
          const reconstructed = snapped + remainder / pixelsPerUnit;
          expect(Math.abs(reconstructed - value)).toBeLessThan(1e-9);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("Property 17: remainder within half a pixel — Math.abs(remainder) <= 0.5", () => {
    fc.assert(
      fc.property(
        fc.record({
          value: fc.float({ min: -100, max: 100, noNaN: true, noDefaultInfinity: true }),
          pixelsPerUnit: fc.float({ min: 0.5, max: 32, noNaN: true, noDefaultInfinity: true }),
        }),
        ({ value, pixelsPerUnit }) => {
          const { remainder } = snapAxis(value, pixelsPerUnit);
          expect(Math.abs(remainder)).toBeLessThanOrEqual(0.5);
        }
      ),
      { numRuns: 200 }
    );
  });
});
