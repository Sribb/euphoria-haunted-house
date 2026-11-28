import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { shade } from "../../src/lib/pixel/helpers";

describe("shade() purity (Requirements 3.1, 3.2, 3.3, 3.4)", () => {
  const rowsArb = fc.array(fc.string({ minLength: 0, maxLength: 12 }), { minLength: 0, maxLength: 8 });
  const swapArb = fc.dictionary(
    fc.string({ minLength: 1, maxLength: 1 }),
    fc.string({ minLength: 0, maxLength: 3 })
  );

  it("Property 5: row count preserved", () => {
    fc.assert(
      fc.property(rowsArb, swapArb, (rows, swap) => {
        const result = shade(rows, swap);
        expect(result.length).toBe(rows.length);
      }),
      { numRuns: 200 }
    );
  });

  it("Property 6: row lengths preserved — catches multi-character values", () => {
    fc.assert(
      fc.property(rowsArb, swapArb, (rows, swap) => {
        const result = shade(rows, swap);
        for (let i = 0; i < rows.length; i++) {
          expect(result[i].length).toBe(rows[i].length);
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 7: transparent pixels preserved — catches dot mapping", () => {
    fc.assert(
      fc.property(
        rowsArb,
        fc
          .dictionary(
            fc.string({ minLength: 1, maxLength: 1 }),
            fc.string({ minLength: 1, maxLength: 1 })
          )
          .map((d) => ({ ...d, ".": "X" })),
        (rows, swap) => {
          const result = shade(rows, swap);
          for (let y = 0; y < rows.length; y++) {
            for (let x = 0; x < rows[y].length; x++) {
              if (rows[y][x] === ".") {
                expect(result[y][x]).toBe(".");
              }
            }
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("Property 8: unmapped characters unchanged", () => {
    fc.assert(
      fc.property(rowsArb, swapArb, (rows, swap) => {
        const result = shade(rows, swap);
        for (let y = 0; y < rows.length; y++) {
          for (let x = 0; x < rows[y].length; x++) {
            const ch = rows[y][x];
            if (!(ch in swap)) {
              expect(result[y][x]).toBe(ch);
            }
          }
        }
      }),
      { numRuns: 200 }
    );
  });
});
