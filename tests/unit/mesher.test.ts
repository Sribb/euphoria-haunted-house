import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { compileSprite } from "../../src/lib/pixel/compile";
import { HAUNTED_PIXEL_PALETTE } from "../../src/lib/pixel/haunted-palette";
import type { PixelSprite } from "../../src/lib/pixel/types";

describe("Sprite mesher (Requirements 2.1, 2.2, 2.3, 2.4, 2.5)", () => {
  const paletteChars = Object.keys(HAUNTED_PIXEL_PALETTE);
  const anyChar = fc.constantFrom(".", ...paletteChars);

  const spriteArb = fc
    .nat({ max: 7 })
    .chain((w) =>
      fc
        .array(fc.array(anyChar, { minLength: w + 1, maxLength: w + 1 }).map((cs) => cs.join("")), {
          minLength: 1,
          maxLength: 8,
        })
        .map(
          (rows) =>
            ({
              id: "test",
              name: "test",
              tags: [],
              blurb: "",
              rows,
            }) satisfies PixelSprite
        )
    );

  it("Property 1: union coverage — rects cover exactly non-transparent pixels", () => {
    fc.assert(
      fc.property(spriteArb, (sprite) => {
        const compiled = compileSprite(sprite);
        const coveredPixels = new Set<string>();

        for (const rect of compiled.rects) {
          for (let y = rect.y; y < rect.y + rect.h; y++) {
            for (let x = rect.x; x < rect.x + rect.w; x++) {
              coveredPixels.add(`${x},${y}`);
            }
          }
        }

        for (let y = 0; y < sprite.rows.length; y++) {
          for (let x = 0; x < sprite.rows[y].length; x++) {
            const ch = sprite.rows[y][x];
            const key = `${x},${y}`;
            if (ch !== ".") {
              expect(coveredPixels.has(key)).toBe(true);
            } else {
              expect(coveredPixels.has(key)).toBe(false);
            }
          }
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 2: no overlap — no two rects share a pixel", () => {
    fc.assert(
      fc.property(spriteArb, (sprite) => {
        const compiled = compileSprite(sprite);
        const coveredPixels = new Set<string>();

        for (const rect of compiled.rects) {
          for (let y = rect.y; y < rect.y + rect.h; y++) {
            for (let x = rect.x; x < rect.x + rect.w; x++) {
              const key = `${x},${y}`;
              expect(coveredPixels.has(key)).toBe(false);
              coveredPixels.add(key);
            }
          }
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 3: single colour per rect — every pixel in a rect has the matching colour", () => {
    fc.assert(
      fc.property(spriteArb, (sprite) => {
        const compiled = compileSprite(sprite);
        const palette = { ...HAUNTED_PIXEL_PALETTE, ...(sprite.palette ?? {}) };

        for (const rect of compiled.rects) {
          for (let y = rect.y; y < rect.y + rect.h; y++) {
            for (let x = rect.x; x < rect.x + rect.w; x++) {
              const ch = sprite.rows[y][x];
              const expectedColor = palette[ch];
              expect(expectedColor).toBeDefined();
              expect(expectedColor.toLowerCase()).toBe(rect.fill.toLowerCase());
            }
          }
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 4: dimensions match — width and height equal rows dimensions", () => {
    fc.assert(
      fc.property(spriteArb, (sprite) => {
        const compiled = compileSprite(sprite);
        expect(compiled.width).toBe(sprite.rows[0].length);
        expect(compiled.height).toBe(sprite.rows.length);
      }),
      { numRuns: 200 }
    );
  });

  it("Property 5: empty sprite yields zero rects", () => {
    fc.assert(
      fc.property(spriteArb, (sprite) => {
        const allDots = sprite.rows.every((row) => [...row].every((ch) => ch === "."));
        const compiled = compileSprite(sprite);
        if (allDots) {
          expect(compiled.rects.length).toBe(0);
        }
      }),
      { numRuns: 200 }
    );
  });
});
