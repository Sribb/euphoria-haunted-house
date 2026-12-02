# Design Document: Boss Battle

## Overview

`src/game/battle.ts` is a pure TypeScript module with no three.js, DOM, or sound imports. It exports `PLAYER_MAX_HP`, the `Turn` type, and the `Battle` class. It delegates all question re-queuing to the existing `QuestionQueue` from `src/game/encounter.ts`. The parallel battle-screen developer codes against the fixed interface described below; it must not change.

## Architecture

```
src/game/battle.ts
  └── imports QuestionQueue from src/game/encounter.ts
  └── imports Question from src/game/room.ts

tests/unit/battle.test.ts
  └── imports Battle, PLAYER_MAX_HP from src/game/battle.ts
  └── imports Question from src/game/room.ts
  └── uses fast-check arbitraries
```

## File Layout

```
src/game/
  battle.ts          new — Battle class and Turn type
tests/unit/
  battle.test.ts     new — property-based tests
```

No other files are created or modified.

## Interface (must not change)

```typescript
import type { Question } from "./room";

export const PLAYER_MAX_HP = 3;

export type Turn = {
  question: Question;   // the question this answer was for
  chosen: number;       // the option index the player chose
  correct: boolean;
  firstTry: boolean;    // true only the first time this question is asked in this battle
  ghostHp: number;      // after this turn
  playerHp: number;     // after this turn, after any revive
  revived: boolean;     // a wrong answer took the player to 0 and the lantern was relit to full
  over: boolean;        // the ghost has 0 HP: the battle is won
};

export class Battle {
  constructor(questions: Question[], playerMaxHp?: number);
  readonly ghostMax: number;
  readonly playerMax: number;
  get ghostHp(): number;
  get playerHp(): number;
  over(): boolean;
  current(): Question;
  answer(chosen: number): Turn;
}
```

## Components and Interfaces

### Battle class

**Data shapes:**

```typescript
class Battle {
  readonly ghostMax: number;          // questions.length
  readonly playerMax: number;         // playerMaxHp ?? PLAYER_MAX_HP

  private _ghostHp: number;           // starts at ghostMax
  private _playerHp: number;          // starts at playerMax
  private _queue: QuestionQueue;      // delegates re-queuing
  private _seen: Set<Question>;       // tracks firstTry: a question is "seen" after its first presentation
}
```

**Constructor validation:**

- `questions.length === 0` → `throw new Error("questions must not be empty")`
- `!Number.isInteger(playerMaxHp) || playerMaxHp < 1` → `throw new Error("playerMaxHp must be a whole number >= 1")`

**`current()`:** delegates to `_queue.current()`. Throws `Error("battle is over")` when `over()`.

**`answer(chosen)`:**

1. Throw `Error("battle is over")` if `over()`.
2. Validate `chosen`: throw `RangeError` if `!Number.isInteger(chosen) || chosen < 0 || chosen >= current().options.length`. State is not modified before this check.
3. Snapshot `question = current()` and `firstTry = !_seen.has(question)`.
4. Mark `_seen.add(question)`.
5. `correct = (chosen === question.correct)`.
6. If correct: call `_queue.answer(true)`, decrement `_ghostHp`.
7. If wrong: call `_queue.answer(false)`, decrement `_playerHp`. If `_playerHp` reaches 0: set `_playerHp = playerMax`, set `revived = true`.
8. Return a `Turn` snapshot with values after all mutations.

**`over()`:** returns `_ghostHp === 0`.

## Correctness Properties

### Property 1: Battle always ends with correct turn count

**Description.** For any 1 to 6 questions, and any answer strategy that answers each question correctly within at most 4 wrong tries, the battle ends after exactly `questions.length + totalWrong` turns, where `totalWrong` is the total number of wrong answers given.

**Validates: Requirements 4.4, 1.2, 1.3**

**Generator:**

```typescript
fc.array(fc.nat({ max: 4 }), { minLength: 1, maxLength: 6 })
```

Each element is the number of wrong answers before the correct one for that question.

---

### Property 2: ghostHp invariants

**Description.** `ghostHp` always equals the number of questions not yet answered correctly, stays in `[0, ghostMax]`, drops by exactly 1 on a correct answer, and never changes on a wrong answer.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4**

**Generator.** Same array-of-misses generator as Property 1.

---

### Property 3: playerHp invariants

**Description.** `playerHp` is always in `[1, playerMax]` after any turn. A wrong answer decrements it by 1, or if it would reach 0, resets it to `playerMax` with `revived = true`. A correct answer never changes `playerHp`.

**Validates: Requirements 2.2, 2.3, 2.4, 2.5**

**Generator.** Same generator, varied `playerMaxHp` with `fc.nat({ max: 4 }).map(n => n + 1)`.

---

### Property 4: over() exactly when ghostHp is 0; throws after

**Description.** `over()` is `true` if and only if `ghostHp === 0`. After `over()`, `current()` and `answer()` both throw.

**Validates: Requirements 4.1, 4.2, 4.3**

**Generator.** Same array-of-misses generator.

---

### Property 5: firstTry is true exactly once per question

**Description.** Across a full battle, `Turn.firstTry` is `true` exactly once for each question: the first time it is presented. Every subsequent presentation has `firstTry === false`.

**Validates: Requirements 3.4**

**Generator.** Same array-of-misses generator with `minLength: 1, maxLength: 6`.

---

### Property 6: Wrong answer with 2+ questions never repeats current question immediately

**Description.** When there are 2 or more questions remaining and the player answers wrong, the question returned by `current()` on the next call is not the same question that was just answered.

**Validates: Requirements 3.3**

**Generator.** Battles with at least 2 questions, each with at least 1 wrong answer.

---

### Property 7: RangeError leaves state unchanged

**Description.** Calling `answer()` with an invalid `chosen` index throws a `RangeError` and leaves `ghostHp`, `playerHp`, and `current()` unchanged.

**Validates: Requirements 5.3, 5.4**

**Generator.**

```typescript
fc.tuple(
  fc.nat({ max: 5 }).map(n => n + 1),          // question count 1..6
  fc.oneof(fc.constant(-1), fc.constant(99), fc.float({ noNaN: true }))
)
```

## Data Models

### Turn

```typescript
type Turn = {
  question: Question;   // the question this answer was for
  chosen: number;       // the option index the player chose
  correct: boolean;
  firstTry: boolean;    // true only the first time this question is asked in this battle
  ghostHp: number;      // after this turn
  playerHp: number;     // after this turn, after any revive
  revived: boolean;     // a wrong answer took the player to 0 and the lantern was relit to full
  over: boolean;        // the ghost has 0 HP: the battle is won
};
```

### Battle internal state

| Field | Type | Description |
|---|---|---|
| `ghostMax` | `number` | Constant: `questions.length` |
| `playerMax` | `number` | Constant: `playerMaxHp ?? PLAYER_MAX_HP` |
| `_ghostHp` | `number` | Questions not yet answered correctly; starts at `ghostMax` |
| `_playerHp` | `number` | Lantern strength; starts at `playerMax`, never below 1 |
| `_queue` | `QuestionQueue` | Delegates question ordering and re-queuing |
| `_seen` | `Set<Question>` | Questions already presented at least once; drives `firstTry` |

## Error Handling

### Constructor errors

- Empty question list: `throw new Error("questions must not be empty")` — prevents a `Battle` with no path to completion.
- Invalid `playerMaxHp`: `throw new Error("playerMaxHp must be a whole number >= 1")` — rejects fractions, zero and negatives.

### answer() errors

- Called after `over()`: `throw new Error("battle is over")` — prevents interaction with a finished battle.
- Invalid `chosen` index: `throw new RangeError(...)` — validation happens before any state mutation, so the battle state is unchanged on throw. The check covers non-integers, negatives, and indices beyond `current().options.length - 1`.

## Testing Strategy

All tests are in `tests/unit/battle.test.ts`, using `vitest` and `fast-check`. Run with `npm run test:unit`. Each property uses `fc.assert(fc.property(...), { numRuns: 200 })`. Tests follow the same style as `tests/unit/encounter.test.ts`.

## Dependencies

No new dependencies. `vitest` and `fast-check` are already in `devDependencies`.
