# Implementation Plan: Boss Battle

## Overview

Implement `src/game/battle.ts` as a pure module and cover it with property-based tests in `tests/unit/battle.test.ts`. No other files are created or modified.

## Tasks

- [x] 1. Implement `src/game/battle.ts`
  - Export `PLAYER_MAX_HP = 3` as a named constant.
  - Export the `Turn` type exactly as specified in the interface.
  - Export the `Battle` class with private fields `_ghostHp`, `_playerHp`, `_queue: QuestionQueue`, `_seen: Set<Question>` and public readonly `ghostMax`, `playerMax`.
  - Constructor: validate `questions.length > 0` (throw `Error`) and `Number.isInteger(playerMaxHp) && playerMaxHp >= 1` (throw `Error`). Initialize `_queue = new QuestionQueue(questions)`, `_seen = new Set()`, `_ghostHp = questions.length`, `_playerHp = playerMax`.
  - `over()`: return `_ghostHp === 0`.
  - `current()`: throw `Error("battle is over")` if `over()`, else delegate to `_queue.current()`.
  - `answer(chosen)`: throw `Error` if `over()`; throw `RangeError` if `chosen` is not a non-negative integer less than `current().options.length` (do not mutate state before this check); snapshot `question` and `firstTry = !_seen.has(question)`, mark `_seen.add(question)`; compute `correct = (chosen === question.correct)`; if correct call `_queue.answer(true)` and decrement `_ghostHp`; if wrong call `_queue.answer(false)` and decrement `_playerHp`, then if `_playerHp <= 0` reset `_playerHp = playerMax` and set `revived = true`; return a `Turn` snapshot.
  - Verify: `npm run typecheck` exits 0.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_

- [x] 2. Write property-based tests in `tests/unit/battle.test.ts`
  - Follow the style of `tests/unit/encounter.test.ts`: `describe` block referencing requirement numbers, `it` blocks named "Property N: ...".
  - **Property 1 (Turn count):** generator `fc.array(fc.nat({ max: 4 }), { minLength: 1, maxLength: 6 })`; drive the battle with that many wrong answers per question then one correct; assert total turns equals `questions.length + sum(missCount)` and `battle.over()` is `true`.
  - **Property 2 (ghostHp invariants):** same generator; after every turn assert `ghostHp` is in `[0, ghostMax]`, drops by 1 on correct and unchanged on wrong.
  - **Property 3 (playerHp invariants):** generator with varied `playerMaxHp = fc.nat({ max: 4 }).map(n => n + 1)`; after every turn assert `playerHp` is in `[1, playerMax]`, decrements on wrong (or revives to `playerMax` if it would reach 0, with `revived = true`), unchanged on correct.
  - **Property 4 (over() and throws):** same generator; assert `over()` is `true` iff `ghostHp === 0`; assert `current()` and `answer(0)` both throw after `over()`.
  - **Property 5 (firstTry once per question):** same generator; assert each question yields `firstTry = true` exactly once across all turns.
  - **Property 6 (no immediate repeat on wrong):** generator with at least 2 questions and at least 1 wrong answer per question; after each wrong answer (while `ghostHp > 0`), assert `current()` returns a different question object than the one just answered.
  - **Property 7 (RangeError leaves state unchanged):** generator: 1–6 questions and an invalid `chosen` (`-1`, `options.length`, or a non-integer); snapshot `ghostHp`, `playerHp`, and the current question reference before the bad call; assert `RangeError` is thrown and all three are identical after.
  - Use `numRuns: 200` on each `fc.assert`.
  - Verify: `npm run test:unit` exits 0 with all 7 properties passing.
  - _Requirements: 1.1–1.4, 2.2–2.5, 3.3, 3.4, 4.1–4.4, 5.3, 5.4_

- [x] 3. Run typecheck and unit tests
  - Run `npm run typecheck`. Fix any type errors before proceeding.
  - Run `npm run test:unit`. All 7 battle properties and all pre-existing unit tests must pass.
  - If any battle property fails, debug `battle.ts` (not the test). Do not weaken a property or suppress a TypeScript error.
  - _Requirements: all_

## Code review (Claude Code, 2026-12-02)

- Reviewed `src/game/battle.ts` and all 12 tests: kept exactly as Kiro wrote them. The interface matches what the battle screen was built against, `QuestionQueue` is reused rather than copied, and `answer()` validates before it changes anything.
- Kiro's own fix to Property 6 (checking the ghost's HP before the turn, not after) is right: with one question left, a missed question has to come straight back.
- Built by Claude Code on top of these rules: `src/ui/battle.ts` (the screen: both health bars, the attack line, verdicts "A direct hit!", "A hit!" and "<attack> hits you!", the relight line), the battle wiring in `src/main.ts` (the face-off framing, the hit and hurt effects, the lantern draining to empty and relighting after 1.5 s), each room's `attacks` names, and browser checks in `tests/e2e/playthrough.mjs` (`bossBattle`).
- One note, not a bug: `firstTry` is tracked by question object identity, so a script that listed the same question object twice would see `firstTry` only once. No room does.

## Notes

- `battle.ts` has no three.js, DOM or sound imports, so it runs cleanly in Vitest's Node environment.
- `QuestionQueue` from `src/game/encounter.ts` is reused directly. Do not copy its shift/push logic into `battle.ts`.
- The fixed interface (exports, signatures, and field names) must not change — a parallel developer is building the battle screen against it.
- `answer()` must validate `chosen` before any state mutation so a `RangeError` leaves the battle unchanged.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] }
  ]
}
```
