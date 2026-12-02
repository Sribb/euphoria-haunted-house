import { describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import data from "../../content/euphoria/investing-fundamentals-1-5.json";
import { deal, OrderRound, SortRound, type MiniGame } from "../../src/game/minigames";
import { ROOMS } from "../../src/game/rooms";

// the rooms' 3D builders draw textures on a canvas, which Node does not have; only the scripts are tested here
vi.mock("../../src/game/foyer", () => ({ buildFoyer: () => null }));
vi.mock("../../src/game/cellar", () => ({ buildCellar: () => null }));
vi.mock("../../src/game/clocktower", () => ({ buildClockTower: () => null }));
vi.mock("../../src/game/gallery", () => ({ buildGallery: () => null }));
vi.mock("../../src/game/kitchen", () => ({ buildKitchen: () => null }));

type Step = { type: string; items?: string[]; statements?: { s: string; a: boolean }[] };
const lessons = (data as { lessons: { steps: Step[] }[] }).lessons;

describe("deal() (the order game's shuffle)", () => {
  it("is always a reordering of every item, and never already in order", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 8 }), fc.array(fc.double({ min: 0, max: 0.999999, noNaN: true }), { minLength: 1, maxLength: 40 }), (n, rolls) => {
        let i = 0;
        const order = deal(n, () => rolls[i++ % rolls.length]);
        expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, k) => k));
        expect(order.some((v, k) => v !== k)).toBe(true);
      }),
      { numRuns: 400 },
    );
  });
});

describe("OrderRound", () => {
  it("ends after every item is placed in order, and counts each wrong pick as one slip", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 6 }), fc.array(fc.nat(), { maxLength: 30 }), (n, noise) => {
        const round = new OrderRound(n);
        let slips = 0;
        let k = 0;
        while (!round.done()) {
          // sometimes one wrong pick among those still to place, then always the right one
          const wrongs = n - round.placed - 1;
          const r = noise[k++ % Math.max(1, noise.length)] ?? 0;
          if (wrongs > 0 && r % 2 === 1) {
            expect(round.pick(round.placed + 1 + (r % wrongs)).right).toBe(false);
            slips++;
          }
          expect(round.pick(round.next()).right).toBe(true);
        }
        expect(round.placed).toBe(n);
        expect(round.slips).toBe(slips);
        expect(() => round.pick(0)).toThrow();
      }),
    );
  });

  it("refuses an item already placed or out of range, and changes nothing", () => {
    const round = new OrderRound(3);
    round.pick(0);
    for (const bad of [0, -1, 3, 1.5]) {
      expect(() => round.pick(bad)).toThrow(RangeError);
      expect([round.placed, round.slips]).toEqual([1, 0]);
    }
  });
});

describe("SortRound", () => {
  it("scores exactly the statements thrown into their own cauldron, and a landed one is never right", () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ text: fc.string(), bin: fc.constantFrom(0 as const, 1 as const) }), { minLength: 1, maxLength: 6 }),
        fc.array(fc.constantFrom(0 as const, 1 as const, null), { minLength: 6, maxLength: 6 }),
        (items, tosses) => {
          const round = new SortRound(items);
          let right = 0;
          items.forEach((item, i) => {
            const res = round.toss(tosses[i]);
            expect(res.answer).toBe(item.bin);
            expect(res.right).toBe(tosses[i] === item.bin);
            if (res.right) right++;
            expect(res.done).toBe(i === items.length - 1);
          });
          expect(round.right).toBe(right);
          expect(round.current()).toBeNull();
          expect(() => round.toss(0)).toThrow();
        },
      ),
    );
  });
});

describe("every room's clue games use the lesson's own content", () => {
  const games = ROOMS.flatMap((r) => Object.entries(r.games ?? {}).map(([id, g]) => [r, id, g] as const));
  it("each clue is a movie or a game, never both or neither", () => {
    for (const r of ROOMS) {
      const ids = [...Object.keys(r.movies), ...Object.keys(r.games ?? {})].sort();
      expect(ids).toEqual(Object.keys(r.clueLabels).sort());
    }
  });
  it.each(games.map(([r, id, g]) => [`${r.name} ${id}`, r.num, g] as [string, number, MiniGame]))("%s", (_, n, g) => {
    const steps = lessons[n - 1].steps;
    if (g.kind === "sort") {
      const set = steps.find((s) => s.type === "trueFalse")!.statements!;
      expect(new Set(g.items.map((x) => x.bin)).size).toBe(2);
      for (const item of g.items) expect(set).toContainEqual({ s: item.text, a: item.bin === 0 });
    } else {
      const all = steps.find((s) => s.type === "dragSort")!.items!;
      const at = g.items.map((x) => all.indexOf(x));
      expect(at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1]))).toBe(true);
    }
  });
});
