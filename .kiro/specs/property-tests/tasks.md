# Implementation Plan: Property-Based Tests

## Overview

Add a Vitest + fast-check unit test suite under `tests/unit/` that verifies six correctness invariants (mesher coverage, `shade()` purity, save round-trip, encounter fairness, player collision, camera snap). Pure functions are extracted from files that currently couple those rules to three.js or the DOM. Each extracted function is tested against today's behaviour first; counterexamples are recorded in `design.md` before any fix is applied. The suite is wired into `npm test` between the typecheck and the existing e2e playthrough.

## Tasks

- [ ] 1. Set up test infrastructure
  - Install `vitest ^2.1.0` and `fast-check ^3.22.0` as devDependencies.
  - Create `vitest.config.ts` at the workspace root: `environment: 'node'`, include pattern `tests/unit/**/*.test.ts`, alias `src` → `<rootDir>/src`.
  - Create the `tests/unit/` directory (a `.gitkeep` or the first test file is fine).
  - Add `"test:unit": "vitest run --config vitest.config.ts"` to `package.json` scripts. Do NOT change the `test` script yet (that is Task 8).
  - Verify: `npm run test:unit` runs and exits 0 (empty suite or no test files is acceptable at this point).
  - _Requirements: 1.1, 1.2, 1.4, 1.5_

- [x] 2. Extract snapAxis and write camera-snap property tests
  - In `src/game/camera.ts`, add a module-level export `snapAxis(value: number, pixelsPerUnit: number): { snapped: number; remainder: number }`. The body is the two lines already inside `FollowCamera.update()`: `const snapped = Math.round(value * pixelsPerUnit) / pixelsPerUnit` and `const remainder = (value - snapped) * pixelsPerUnit`. Update `FollowCamera.update()` to call `snapAxis` for the `r` and `u` axes; observable game behaviour is unchanged.
  - Write `tests/unit/camera-snap.test.ts` with:
    - **Property 16 (Reconstruction):** for all `value` and `pixelsPerUnit`, `snapped + remainder / pixelsPerUnit === value` within 1e-9. Generator: `fc.record({ value: fc.float({ min: -100, max: 100, noNaN: true, noDefaultInfinity: true }), pixelsPerUnit: fc.float({ min: 0.5, max: 32, noNaN: true, noDefaultInfinity: true }) })`.
    - **Property 17 (Half-pixel bound):** `Math.abs(remainder) <= 0.5` for all inputs. Same generator.
  - Run `npm run test:unit`. If either property fails, record the shrunk counterexample in `design.md` under Findings (property name, shrunk input, observed output). Apply the minimum fix, then re-run.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0.
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 3. Extract resolveMovement and write movement property tests
  - Create `src/game/movement.ts` exporting:
    - `export const RADIUS = 0.28`
    - `export type Bounds = { x0: number; x1: number; z0: number; z1: number }`
    - `export function resolveMovement(pos: { x: number; z: number }, vel: { x: number; z: number }, dt: number, walk: Bounds, colliders: Rect[], blockers: Blocker[]): { x: number; z: number }` — containing the `hit(x, z)` check and the two independent axis updates copied from `Player.update()`. No three.js imports.
  - Update `src/game/player.ts` to import `RADIUS` and `resolveMovement` from `movement.ts` and call `resolveMovement` instead of the inline hit/step logic. Behaviour unchanged.
  - Write `tests/unit/movement.test.ts` with:
    - **Property 14 (Stays inside bounds):** starting from any valid position, after any sequence of up to 50 steps, `walk.x0 <= x <= walk.x1` and `walk.z0 <= z <= walk.z1`. Use a fixed scenario: `walk = { x0: 0, x1: 8, z0: 0, z1: 8 }`, one rect collider `{ x0: 3, z0: 3, x1: 5, z1: 5 }`, one blocker `{ x: 6.5, z: 6.5, r: 0.55 }`. Filter start positions outside both collider and blocker.
    - **Property 15 (No collider overlap):** after every step, the player circle (radius 0.28) does not intersect any rect collider or blocker.
  - Run `npm run test:unit`. Record any counterexample in `design.md` Findings. Apply the minimum fix, then re-run.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0; `npm run test:e2e` still passes.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 4. Extract QuestionQueue and write encounter property tests
  - Create `src/game/encounter.ts` exporting the `QuestionQueue` class with:
    - `constructor(questions: Question[])` — copies the array
    - `current(): Question` — returns `queue[0]`
    - `done(): boolean` — returns `queue.length === 0`
    - `answer(correct: boolean): void` — `shift()` on correct; `shift()` then `push()` on wrong
    - No three.js or DOM imports.
  - Update `encounter()` in `src/main.ts` to construct a `QuestionQueue` and call `.current()`, `.answer(good)`, and `.done()` in its `while` loop, replacing the inline `queue` array and `queue.shift()` / `queue.push(q)` calls. Turn count, unrest, and question order are unchanged.
  - Write `tests/unit/encounter.test.ts` with:
    - **Property 11 (Total turns):** a simulated encounter driven by a `missCount` array takes exactly `questions.length + sum(missCount)` turns and ends with `.done() === true`. Generator: `fc.array(fc.nat({ max: 5 }), { minLength: 1, maxLength: 5 })`.
    - **Property 12 (Each question correct exactly once):** across the whole encounter, each question receives `.answer(true)` exactly once.
    - **Property 13 (No consecutive duplicate):** the same question does not appear at consecutive positions unless it was the only question in the queue at that turn.
  - Run `npm run test:unit`. Record any counterexample in `design.md` Findings. Apply the minimum fix, then re-run.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0.
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [x] 5. Write sprite mesher property tests
  - Write `tests/unit/mesher.test.ts`. `compileSprite` from `src/lib/pixel/compile.ts` is already pure — no extraction needed.
  - Build a `spriteArb` generator: uniform-width rows whose characters are drawn from `'.'` plus every key in `HAUNTED_PIXEL_PALETTE`.
  - Include:
    - **Property 1 (Union coverage):** the union of all `PixelRect` regions equals exactly the set of non-transparent pixel positions.
    - **Property 2 (No overlap):** no two rects share a pixel position.
    - **Property 3 (Single colour per rect):** every pixel covered by a rect maps to the same palette colour as `rect.fill`.
    - **Property 4 (Dimensions):** `compiledSprite.width === rows[0].length` and `compiledSprite.height === rows.length`.
  - Run `npm run test:unit`. Record any counterexample in `design.md` Findings. Apply the minimum fix, then re-run.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 6. Write shade() property tests, record findings, then fix
  - Write `tests/unit/shade.test.ts` with:
    - **Property 5 (Row count):** `shade(rows, swap).length === rows.length` for any rows and any swap.
    - **Property 6 (Row lengths):** every output row has the same length as the corresponding input row. Generator must include swap entries whose values are multi-character strings, to exercise the bug.
    - **Property 7 (Transparent pixels):** any position holding `'.'` in the input holds `'.'` in the output. Generator forces a `swap` entry `{ '.': 'X' }` to exercise the adversarial case.
    - **Property 8 (Unmapped characters unchanged):** a character absent from `swap` is returned unchanged.
  - Run `npm run test:unit` against `shade()` **exactly as it exists in `src/lib/pixel/helpers.ts` today, with no changes to that file yet**.
  - If P6 or P7 fail: record each shrunk counterexample in `design.md` under Findings — property name, shrunk input (the failing `rows` and `swap`), observed output, and what a player would see (e.g. "sprite row grows by one character, garbling subsequent frames").
  - Only after recording: apply the minimum fix to `shade()` in `src/lib/pixel/helpers.ts` — guard against multi-character values and preserve `'.'` pixels regardless of `swap`.
  - Add a note to the `helpers.ts` file header comment describing the change and the date.
  - Add a note to the README's "Reused from Euphoria" section describing the change.
  - Re-run `npm run test:unit`. Confirm all four shade properties pass.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 7. Extract parseSave and write save-parser property tests, record findings, then fix
  - Create `src/game/save.ts` exporting:
    - `export type SavePayload = { room: number; found: string[]; freed: boolean }`
    - `export function parseSave(raw: unknown): SavePayload | null`
  - The **initial extraction** must mirror today's logic from `load()` in `src/main.ts` exactly — the check is `s && ROOMS[s.room]` with no field-type validation. No field types are checked yet.
  - Update `src/main.ts` to import `parseSave` from `save.ts` and call it: `const payload = parseSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')); if (payload && ROOMS[payload.room]) return enterRoom(payload.room, payload.found, payload.freed);`
  - Write `tests/unit/save-parser.test.ts` with:
    - **Property 9 (Round-trip fidelity):** `parseSave` applied to any valid `SavePayload` object returns a value with identical `room`, `found`, and `freed` fields. Generator: `fc.record({ room: fc.nat({ max: 4 }), found: fc.array(fc.string()), freed: fc.boolean() })`.
    - **Property 10 (Rejects invalid payloads):** `parseSave` returns `null` for every structurally invalid value: `null`, numbers, strings, arrays, and objects where `room` is a string/fraction/negative, `found` is not an array of strings, or `freed` is not a boolean.
  - Run `npm run test:unit` against the **initial (unstrengthened) extraction**.
  - If P10 finds counterexamples: record each in `design.md` Findings — property, shrunk input, observed output, what a player would see (e.g. "game calls `enterRoom` with `room = 'abc'` and crashes").
  - Only after recording: apply the full validation from design.md — `Number.isInteger(v) && v >= 0` for `room`, `Array.isArray` with `typeof e === 'string'` for every element of `found`, `typeof freed === 'boolean'`.
  - Re-run `npm run test:unit`. Confirm both save-parser properties pass.
  - Verify: `npm run typecheck` exits 0; `npm run test:unit` exits 0.
  - _Requirements: 4.5, 4.6, 4.7, 4.8, 4.9_

- [x] 8. Wire test:unit into npm test
  - Update `package.json` scripts:
    - `"test": "npm run typecheck && vitest run --config vitest.config.ts && npm run test:e2e"`
    - `"test:unit": "vitest run --config vitest.config.ts"` (confirm it is present and correct)
  - Verify: `npm run test:unit` exits 0; the `test` script in `package.json` reads `typecheck → vitest run → test:e2e` in that order (inspect the script text — do not run the full e2e in this step if it requires Chrome).
  - _Requirements: 1.2, 1.3_

- [x] 9. Final verification
  - Run `npm run typecheck`. Confirm exit 0.
  - Run `npm run test:unit`. Confirm exit 0 and all 17 properties pass.
  - Run `npm test`. Confirm exit 0 (typecheck + unit tests + e2e playthrough).
  - Run `npm run build`. Confirm exit 0 with no type or bundle errors.
  - If any step fails: fix the root cause. Do not weaken a property, suppress a TypeScript error, or skip a test.
  - _Requirements: 1.1, 1.2, 1.3, 1.6_

## Notes

- Tasks 2–7 all follow the same run-first principle: extract, test against today's behaviour, record any counterexample found by fast-check in `design.md` Findings, then fix.
- Tasks 6 and 7 are the most likely to surface real bugs (`shade()` multi-char values, `parseSave` missing type checks). The methodology constraint requires the counterexample to be recorded before the fix is applied.
- `src/lib/pixel/helpers.ts` is marked as reused from Euphoria. Any change to it must be noted in its file header and in the README's "Reused from Euphoria" section (see the structure steering rule).
- All test files run in a Node environment with no DOM or three.js. If an import chain pulls in three.js, the extracted pure function must be in a file that breaks that chain.
- The `test:unit` script uses `vitest run` (single-pass, not watch mode) so it is safe to call from `npm test`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3", "4", "5", "6", "7"] },
    { "id": 2, "tasks": ["8"] },
    { "id": 3, "tasks": ["9"] }
  ]
}
```
