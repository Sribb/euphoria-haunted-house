import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { TUTORIAL_STEPS, tutorialLine, tutorialStep } from "../../src/game/tutorial";
import { WALK_IN, titleView, walkInView } from "../../src/game/walk-in";

const progress = fc.record({ moved: fc.boolean(), lit: fc.integer({ min: 0, max: 3 }), freed: fc.boolean() });
const order = (s: { moved: boolean; lit: number; freed: boolean }) => TUTORIAL_STEPS.indexOf(tutorialStep(s));

describe("the first room's tutorial", () => {
  it("starts by teaching how to walk", () => {
    expect(tutorialStep({ moved: false, lit: 0, freed: false })).toBe("move");
  });

  it("follows the room in order: walk, a clue, the candles, the ghost, the door", () => {
    expect([
      tutorialStep({ moved: true, lit: 0, freed: false }),
      tutorialStep({ moved: true, lit: 1, freed: false }),
      tutorialStep({ moved: true, lit: 3, freed: false }),
      tutorialStep({ moved: true, lit: 3, freed: true }),
    ]).toEqual(["clue", "candles", "ghost", "door"]);
  });

  it("never goes back a step when the player does more", () => {
    fc.assert(fc.property(progress, fc.boolean(), fc.integer({ min: 0, max: 3 }), fc.boolean(), (s, moved, extra, freed) => {
      const later = { moved: s.moved || moved, lit: Math.min(3, s.lit + extra), freed: s.freed || freed };
      expect(order(later)).toBeGreaterThanOrEqual(order(s));
    }));
  });

  it("says something for every step, on keys and on touch, with no dashes and the ghost's name capitalised", () => {
    fc.assert(fc.property(fc.constantFrom(...TUTORIAL_STEPS), fc.boolean(), (step, touch) => {
      const line = tutorialLine(step, touch, "the Miser");
      expect(line.length).toBeGreaterThan(10);
      expect(line.length).toBeLessThanOrEqual(110);
      expect(line).not.toMatch(/[–—]/);
      expect(line).not.toMatch(/\. the /);
      if (!touch) expect(line).not.toMatch(/tap/i);
      if (touch) expect(line).not.toMatch(/press E|WASD/);
    }));
  });
});

describe("the walk in through the front door", () => {
  const from = titleView(3, true, false, 1);

  it("starts exactly where the title was looking, with the door shut and the screen clear", () => {
    const { view, door, dark } = walkInView(0, from);
    expect(view.yaw).toBeCloseTo(from.yaw);
    expect(view.zoom).toBeCloseTo(from.zoom);
    expect(view.target.distanceTo(from.target)).toBeCloseTo(0);
    expect([door, dark]).toEqual([0, 0]);
  });

  it("ends at the open door, facing it, in black", () => {
    const { view, door, dark } = walkInView(WALK_IN.end, from);
    expect(view.yaw).toBeCloseTo(0);
    expect(view.zoom).toBeCloseTo(2.6);
    expect([door, dark]).toEqual([1, 1]);
  });

  it("only ever moves closer, opens the door further and gets darker as time passes", () => {
    fc.assert(fc.property(fc.double({ min: 0, max: WALK_IN.end, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, k) => {
      const b = a + k * (WALK_IN.end - a);
      const x = walkInView(a, from), y = walkInView(b, from);
      expect(y.view.zoom).toBeGreaterThanOrEqual(x.view.zoom - 1e-9);
      expect(y.door).toBeGreaterThanOrEqual(x.door);
      expect(y.dark).toBeGreaterThanOrEqual(x.dark);
    }));
  });

  it("keeps the screen clear until the door is open", () => {
    expect(walkInView(WALK_IN.doorOpen, from).dark).toBe(0);
  });
});
