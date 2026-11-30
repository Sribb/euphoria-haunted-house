import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { readChallenge } from "../../src/ui/share";

// The ?beat= value comes from whoever made the link, so it is untrusted input.
describe("readChallenge() (the ?beat= score in a shared link)", () => {
  it("never throws, and only ever returns a possible score", () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const c = readChallenge(`?beat=${encodeURIComponent(raw)}`);
        if (c) {
          expect(Number.isInteger(c.right) && Number.isInteger(c.of)).toBe(true);
          expect(c.right).toBeGreaterThanOrEqual(0);
          expect(c.right).toBeLessThanOrEqual(c.of);
          expect(c.of).toBeGreaterThanOrEqual(1);
          expect(c.of).toBeLessThanOrEqual(30);
        }
      }),
      { numRuns: 500 },
    );
  });

  it("reads back every score a share can make", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 30 }).chain((of) => fc.tuple(fc.integer({ min: 0, max: of }), fc.constant(of))), ([right, of]) => {
        expect(readChallenge(`?beat=${right}-${of}`)).toEqual({ right, of });
      }),
    );
  });

  it("ignores a link without a score", () => {
    expect(readChallenge("")).toBeNull();
    expect(readChallenge("?beat=")).toBeNull();
    expect(readChallenge("?beat=16-15")).toBeNull();
    expect(readChallenge("?beat=3-0")).toBeNull();
  });
});
