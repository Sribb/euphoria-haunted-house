import { stepOf } from "./lesson";

/**
 * Clue games. Instead of a movie, some clues play a short game built from the lesson's own practice steps:
 *   sort:  the lesson's true-or-false statements fall one at a time; throw each into the True or False cauldron.
 *   order: the lesson's drag-to-order items, shuffled; pick them in order, first to last.
 * Every statement and item is the lesson's own text (scripts/check-lessons.mjs checks the picks). The rules
 * below are pure, so tests can play them without a page.
 */

export type SortItem = { text: string; bin: 0 | 1 };
export type GameMeta = { kicker: string; title: string };
export type SortGame = GameMeta & { kind: "sort"; how: string; bins: [string, string]; items: SortItem[] };
export type OrderGame = GameMeta & { kind: "order"; how: string; ends: [string, string]; items: string[] };
export type MiniGame = SortGame | OrderGame;

type Statement = { s: string; a: boolean };

/** A true-or-false sort: each statement is picked from lesson `n`'s trueFalse set by how it starts. */
export const sortGame = (n: number, starts: string[], meta: GameMeta): SortGame => {
  const set = stepOf<{ type: string; statements: Statement[] }>(n, "trueFalse").statements;
  const items = starts.map((prefix): SortItem => {
    const found = set.filter((x) => x.s.startsWith(prefix));
    if (found.length !== 1) throw new Error(`lesson ${n} has ${found.length} true-or-false statements starting "${prefix}"`);
    return { text: found[0].s, bin: found[0].a ? 0 : 1 };
  });
  return { kind: "sort", ...meta, how: "Throw each statement into the right cauldron before it lands.", bins: ["True", "False"], items };
};

/**
 * An ordering game from lesson `n`'s dragSort step, which lists its items in the right order. `picks` are
 * indices into that list, in increasing order, so a subset keeps the lesson's order.
 */
export const orderGame = (n: number, picks: number[], ends: [string, string], meta: GameMeta): OrderGame => {
  const step = stepOf<{ type: string; prompt: string; items: string[] }>(n, "dragSort");
  if (picks.length < 2 || picks.some((p, i) => !Number.isInteger(p) || p < 0 || p >= step.items.length || (i > 0 && p <= picks[i - 1]))) {
    throw new Error(`lesson ${n}: order picks must be increasing indices into its ${step.items.length} items`);
  }
  return { kind: "order", ...meta, how: step.prompt.replace(/:$/, "."), ends, items: picks.map((p) => step.items[p]) };
};

/** One round of the sort game. `toss(null)` means the statement landed before it was thrown. */
export class SortRound {
  private at = 0;
  right = 0;
  constructor(readonly items: SortItem[]) {
    if (!items.length) throw new Error("a sort round needs at least one statement");
  }
  current(): SortItem | null { return this.items[this.at] ?? null; }
  done(): boolean { return this.at >= this.items.length; }
  toss(bin: 0 | 1 | null): { right: boolean; answer: 0 | 1; done: boolean } {
    const item = this.current();
    if (!item) throw new Error("the sort round is over");
    const right = bin === item.bin;
    if (right) this.right++;
    this.at++;
    return { right, answer: item.bin, done: this.done() };
  }
}

/** One round of the order game. Items are named by their place in the right order (0 comes first). */
export class OrderRound {
  placed = 0;
  slips = 0;
  constructor(readonly count: number) {
    if (!Number.isInteger(count) || count < 2) throw new Error("an order round needs at least two items");
  }
  next(): number { return this.placed; }
  done(): boolean { return this.placed >= this.count; }
  pick(item: number): { right: boolean; done: boolean } {
    if (this.done()) throw new Error("the order round is over");
    if (!Number.isInteger(item) || item < this.placed || item >= this.count) throw new RangeError(`item ${item} is not one still to place`);
    const right = item === this.placed;
    if (right) this.placed++;
    else this.slips++;
    return { right, done: this.done() };
  }
}

/** The items' places in a shuffled deal that is never already in order. */
export const deal = (count: number, rng: () => number = Math.random): number[] => {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let tries = 0; tries < 20; tries++) {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.some((v, i) => v !== i)) return order;
  }
  // a stuck random source: swapping the first two is never in order
  return order.map((_, i) => (i === 0 ? 1 : i === 1 ? 0 : i));
};
