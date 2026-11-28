# Design Document: Property-Based Tests

## Overview

This document describes the design for the property-based test suite for Euphoria Haunted House. The suite uses Vitest and fast-check to verify six correctness invariants identified in the tech steering document. All test subjects are pure functions; where the game currently embeds the logic inside class methods that touch three.js, the DOM, or WebGL, the minimum pure function is extracted into a testable form without changing observable game behaviour.

The test files live under `tests/unit/` and run as part of `npm test`, between the TypeScript typecheck and the existing end-to-end playthrough. No new runtime dependencies are introduced. The only new devDependencies are `vitest` and `fast-check`.

## Architecture

```mermaid
graph TD
    A[npm test] --> B[tsc --noEmit]
    B --> C[vitest run --config vitest.config.ts]
    C --> D[tests/unit/mesher.test.ts]
    C --> E[tests/unit/shade.test.ts]
    C --> F[tests/unit/save-parser.test.ts]
    C --> G[tests/unit/encounter.test.ts]
    C --> H[tests/unit/movement.test.ts]
    C --> I[tests/unit/camera-snap.test.ts]
    C --> J[npm run test:e2e]

    D --> K[src/lib/pixel/compile.ts compileSprite]
    E --> L[src/lib/pixel/helpers.ts shade]
    F --> M[src/game/save.ts parseSave]
    G --> N[src/game/encounter.ts QuestionQueue]
    H --> O[src/game/movement.ts resolveMovement]
    I --> P[src/game/camera.ts snapAxis]
```

## File Layout

```
tests/unit/
  mesher.test.ts          R2 — sprite mesher coverage
  shade.test.ts           R3 — shade() purity
  save-parser.test.ts     R4.5–4.9 — save round-trip and validation
  encounter.test.ts       R5 — encounter queue fairness
  movement.test.ts        R6 — player collision
  camera-snap.test.ts     R7 — camera snap accuracy
src/game/
  movement.ts             new — extracted from Player.update() in player.ts
  encounter.ts            new — QuestionQueue extracted from encounter() in main.ts; encounter() calls it
  save.ts                 new — extracted from load() in main.ts
vitest.config.ts          new
```

Existing files modified:

| File | Change |
|---|---|
| `package.json` | add `vitest`, `fast-check` to devDependencies; add `test:unit` script; update `test` script |
| `src/game/player.ts` | call `resolveMovement` from movement.ts instead of inline hit/step logic |
| `src/main.ts` | call `QuestionQueue` from encounter.ts; export `parseSave` moved to save.ts |
| `src/game/camera.ts` | export `snapAxis` as a module-level function |
| `src/lib/pixel/helpers.ts` | fix `shade()` if the property test finds the transparent-pixel or multi-char-value bugs (see Findings) |

## Components and Interfaces

### Test infrastructure (vitest.config.ts)

```typescript
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
  resolve: {
    alias: {
      src: path.resolve(__dirname, 'src'),
    },
  },
})
```

The `environment: 'node'` setting means tests run without jsdom or a browser. All subjects under test must be pure functions that do not import three.js, the DOM, or WebGL. If a file under test has a three.js import at the top level, the import chain must be broken by extracting the pure function into a file with no three.js imports.

### package.json changes

```json
{
  "scripts": {
    "test": "npm run typecheck && vitest run --config vitest.config.ts && npm run test:e2e",
    "test:unit": "vitest run --config vitest.config.ts",
    "test:e2e": "node tests/e2e/playthrough.mjs"
  },
  "devDependencies": {
    "fast-check": "^3.22.0",
    "vitest": "^2.1.0"
  }
}
```

### Extracted: parseSave (src/game/save.ts)

```typescript
export type SavePayload = { room: number; found: string[]; freed: boolean }

export function parseSave(raw: unknown): SavePayload | null
```

The function receives the already-parsed JSON value (not the raw string). `load()` in `src/main.ts` already calls `JSON.parse` and catches parse errors; `parseSave` only validates the structure of the resulting value.

Validation rules:
- `raw` is a non-null object (not an array, not a primitive)
- `raw.room` is a non-negative integer (`Number.isInteger(v) && v >= 0`)
- `raw.found` is an `Array` where every element is a string (`typeof e === 'string'`)
- `raw.freed` is a boolean (`typeof v === 'boolean'`)
- Returns `null` for any value that does not satisfy all four rules

> The extraction starts with today's behaviour: `s && ROOMS[s.room]`, with no field-type validation. Properties P9 and P10 run against this initial extraction. Any counterexample fast-check finds is recorded in Findings before the stricter validation is added.

`src/main.ts` is updated to: `const payload = parseSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')); if (payload && ROOMS[payload.room]) return enterRoom(payload.room, payload.found, payload.freed);`

### Extracted: resolveMovement (src/game/movement.ts)

```typescript
import type { Rect } from './room'
import type { Blocker } from './player'

export type Bounds = { x0: number; x1: number; z0: number; z1: number }

export function resolveMovement(
  pos: { x: number; z: number },
  vel: { x: number; z: number },
  dt: number,
  walk: Bounds,
  colliders: Rect[],
  blockers: Blocker[],
): { x: number; z: number }
```

The function contains a copy of the `hit(x, z)` check and the two independent axis updates from `Player.update()`. `Player.update()` is updated to call this function so the game behaviour is unchanged. The `RADIUS` constant (0.28) lives in `movement.ts`; `player.ts` imports it from there.

```typescript
const RADIUS = 0.28

function hit(
  x: number, z: number,
  walk: Bounds,
  colliders: Rect[],
  blockers: Blocker[],
): boolean {
  if (x < walk.x0 || x > walk.x1 || z < walk.z0 || z > walk.z1) return true
  if (colliders.some(r => x > r.x0 - RADIUS && x < r.x1 + RADIUS && z > r.z0 - RADIUS && z < r.z1 + RADIUS)) return true
  if (blockers.some(b => Math.hypot(x - b.x, z - b.z) < b.r + RADIUS)) return true
  return false
}

export function resolveMovement(pos, vel, dt, walk, colliders, blockers) {
  let { x, z } = pos
  const nx = x + vel.x * dt
  if (!hit(nx, z, walk, colliders, blockers)) x = nx
  const nz = z + vel.z * dt
  if (!hit(x, nz, walk, colliders, blockers)) z = nz
  return { x, z }
}
```

`movement.ts` has no imports from three.js or the DOM.

### Extracted: QuestionQueue (src/game/encounter.ts)

The real queue rule from `encounter()` is extracted into a small class `QuestionQueue`:

```typescript
import type { Question } from './room'

export class QuestionQueue {
  private queue: Question[]

  constructor(questions: Question[]) {
    this.queue = [...questions]
  }

  /** The question the player is currently being asked. */
  current(): Question {
    return this.queue[0]
  }

  /** Returns true if the encounter is over. */
  done(): boolean {
    return this.queue.length === 0
  }

  /**
   * Advance the queue by one answer.
   * - correct = true  → remove the question (unrest decreases)
   * - correct = false → move the question to the back
   *
   * The comment in encounter() explains why wrong answers go to the back
   * and not immediately back to the front: on a two-option question, putting
   * it at the front would reveal the correct answer on the very next turn.
   */
  answer(correct: boolean): void {
    const q = this.queue.shift()!
    if (!correct) this.queue.push(q)
  }
}
```

`encounter()` in `src/main.ts` is updated to construct a `QuestionQueue` and call `.current()`, `.answer(good)`, and `.done()` in its while loop, replacing the inline `queue` array and `queue.shift()` / `queue.push(q)` calls. The observable game behaviour (order of questions, number of turns, unrest count) is unchanged.

The `encounter.ts` file has no imports from three.js or the DOM.

### Extracted: snapAxis (src/game/camera.ts)

```typescript
export function snapAxis(
  value: number,
  pixelsPerUnit: number,
): { snapped: number; remainder: number }
```

Extracted from the relevant lines in `FollowCamera.update()`:

```typescript
const snapped = Math.round(value * pixelsPerUnit) / pixelsPerUnit
const remainder = (value - snapped) * pixelsPerUnit
return { snapped, remainder }
```

The function is exported at module level. `FollowCamera.update()` calls it for the right (`r`) and up (`u`) axes, replacing the inline computation. The `FollowCamera` class behaviour is unchanged.

## Data Models

### SavePayload

```typescript
type SavePayload = {
  room: number    // non-negative integer, 0 to TOTAL_ROOMS - 1
  found: string[] // clue IDs collected in this room
  freed: boolean  // whether this room's ghost has been freed
}
```

### Bounds (movement.ts)

```typescript
type Bounds = { x0: number; x1: number; z0: number; z1: number }
```

### QuestionQueue

**QuestionQueue** is the data model for encounter state. Its full interface is defined in `src/game/encounter.ts`.

## Correctness Properties

Each property is driven by fast-check arbitraries. The requirement numbers reference `requirements.md`.

---

### Property 1: Mesher union coverage

**Description.** The union of all emitted `PixelRect` regions equals exactly the set of non-transparent pixel positions in the sprite rows.

**Validates: Requirements 2.1, 2.5**

**Generator.**

```typescript
const paletteChars = Object.keys(HAUNTED_PIXEL_PALETTE) // all valid non-dot chars
const anyChar = fc.constantFrom('.', ...paletteChars)
const spriteArb = fc.nat({ max: 7 }).chain(w =>
  fc.array(
    fc.array(anyChar, { minLength: w + 1, maxLength: w + 1 }).map(cs => cs.join('')),
    { minLength: 1, maxLength: 8 }
  ).map(rows => ({
    id: 'test', name: 'test', tags: [], blurb: '', rows,
  } satisfies PixelSprite))
)
```

**Pure function.** `compileSprite` from `src/lib/pixel/compile.ts`. Already pure — no extraction needed.

**Check.** For each `(x, y)` position: it appears in exactly one rect if its character is non-transparent, and in zero rects if its character is `'.'`.

---

### Property 2: Mesher no overlap

**Description.** No two emitted rectangles share a pixel position.

**Validates: Requirements 2.2**

**Generator.** Same `spriteArb` as P1.

**Pure function.** `compileSprite`. No extraction needed.

**Check.** For every pair of rects `(a, b)`, their pixel sets are disjoint. Two rects overlap when their x-ranges and y-ranges both intersect.

---

### Property 3: Mesher single colour per rect

**Description.** Every pixel covered by a `PixelRect` maps to the same palette colour as `rect.fill`.

**Validates: Requirements 2.3**

**Generator.** Same `spriteArb` as P1.

**Pure function.** `compileSprite`. No extraction needed.

**Check.** For each rect, every `(x + dx, y + dy)` position has a character whose palette entry equals `rect.fill`.

---

### Property 4: Mesher dimensions

**Description.** The compiled sprite's `width` and `height` equal `rows[0].length` and `rows.length`.

**Validates: Requirements 2.4**

**Generator.** Same `spriteArb` as P1.

**Pure function.** `compileSprite`. No extraction needed.

---

### Property 5: shade() row count

**Description.** `shade()` always returns an array with the same number of rows as the input.

**Validates: Requirements 3.1**

**Generator.**

```typescript
const rowsArb = fc.array(
  fc.string({ minLength: 0, maxLength: 12 }),
  { minLength: 0, maxLength: 8 }
)
const swapArb = fc.dictionary(
  fc.string({ minLength: 1, maxLength: 1 }),
  fc.string({ minLength: 0, maxLength: 3 })
)
```

**Pure function.** `shade` from `src/lib/pixel/helpers.ts`. Already pure — no extraction needed.

---

### Property 6: shade() row lengths preserved

**Description.** Every row returned by `shade()` has the same length as the corresponding input row.

**Validates: Requirements 3.2**

**Generator.** Same `rowsArb` and `swapArb` as P5. This property is specifically designed to catch the multi-character-value bug: a `swap` entry mapping one character to two or more characters would change the row length.

**Pure function.** `shade`. No extraction needed.

**Note.** **Run order.** Run this property against `shade()` exactly as it exists today before making any changes. If it fails, record the shrunk counterexample in Findings, then apply the fix.

---

### Property 7: shade() transparent pixels preserved

**Description.** Any position holding `'.'` in the input holds `'.'` in the output, regardless of what `swap` maps `'.'` to.

**Validates: Requirements 3.3**

**Generator.** Same `rowsArb`. For `swap`, use an arbitrary that always includes a `"."` key with a non-dot value to exercise the adversarial case:

```typescript
const swapWithDotArb = fc.dictionary(
  fc.string({ minLength: 1, maxLength: 1 }),
  fc.string({ minLength: 1, maxLength: 1 })
).map(d => ({ ...d, '.': 'X' }))  // force a dot mapping to a non-dot value
```

**Pure function.** `shade`. No extraction needed.

**Note.** **Run order.** Run this property against `shade()` exactly as it exists today before making any changes. If it fails, record the shrunk counterexample in Findings, then apply the fix.

---

### Property 8: shade() unmapped characters unchanged

**Description.** A character not present in `swap` is returned unchanged.

**Validates: Requirements 3.4**

**Generator.** `rowsArb` and `swapArb` as above.

**Pure function.** `shade`. No extraction needed.

---

### Property 9: Save round-trip fidelity

**Description.** `parseSave` applied to a valid `SavePayload` object returns the same object (by field value equality).

**Validates: Requirements 4.5**

**Generator.**

```typescript
const validPayloadArb = fc.record({
  room: fc.nat({ max: 4 }),
  found: fc.array(fc.string()),
  freed: fc.boolean(),
})
```

**Pure function.** `parseSave` from `src/game/save.ts`. Extracted from `load()` in `src/main.ts`.

---

### Property 10: Save parser rejects invalid payloads

**Description.** `parseSave` returns `null` for every structurally invalid value.

**Validates: Requirements 4.6, 4.7, 4.8**

**Generator.**

```typescript
const invalidPayloadArb = fc.oneof(
  fc.constant(null),
  fc.integer(),
  fc.float(),
  fc.string(),
  fc.array(fc.anything()),
  fc.record({
    room: fc.oneof(fc.string(), fc.float({ noInteger: true }), fc.constant(-1)),
    found: fc.oneof(
      fc.constant(null),
      fc.integer(),
      fc.array(fc.oneof(fc.integer(), fc.constant(null)))
    ),
    freed: fc.oneof(fc.string(), fc.integer()),
  }),
)
```

**Pure function.** `parseSave`. Extracted.

---

### Property 11: Encounter total turns

**Description.** A simulated encounter takes exactly `questions.length + sum(missCount)` turns.

**Validates: Requirements 5.3, 5.4**

**Generator.**

```typescript
const encounterArb = fc.array(fc.nat({ max: 5 }), { minLength: 1, maxLength: 5 })
  .map(missCount => ({
    questions: missCount.map((_, i) => ({
      prompt: `Q${i}`, options: ['A', 'B'], correct: 0, right: 'Yes', wrong: 'No',
    } satisfies Question)),
    missCount,
  }))
```

**Pure function.** `QuestionQueue` from `src/game/encounter.ts`. Extracted from `encounter()` in `src/main.ts`.

**Check.** Drive a `QuestionQueue` with the generated `missCount` script — call `.answer(false)` for each miss, then `.answer(true)` for the correct answer, count total calls to `.answer()`. Check that the total equals `questions.length + sum(missCount)` and `.done()` is true at the end.

---

### Property 12: Encounter each question answered correctly exactly once

**Description.** Across the whole simulated encounter, each question's correct-answer count equals exactly 1.

**Validates: Requirements 5.2, 5.5**

**Generator.** Same `encounterArb` as P11.

**Pure function.** `QuestionQueue` from `src/game/encounter.ts`. Extracted from `encounter()` in `src/main.ts`.

**Check.** Same driving strategy. Track correct-answer calls per question. Each question must receive exactly one `.answer(true)`.

**Description.** The same question never appears at positions `i` and `i+1` in the turn sequence unless it was the only question in the queue at turn `i`.

**Validates: Requirements 5.6**

**Generator.** Same `encounterArb` as P11.

**Pure function.** `QuestionQueue` from `src/game/encounter.ts`. Extracted from `encounter()` in `src/main.ts`.

**Check.** Track `queue.current()` before each `.answer()` call. Check that the same question does not appear at consecutive positions unless it was the only item in the queue (i.e., `queue.length === 1` before that answer).

---

### Property 14: Player stays inside bounds

**Description.** After every step, the player position is inside `Room.bounds` (strictly: `x0 ≤ x ≤ x1`, `z0 ≤ z ≤ z1`).

**Validates: Requirements 6.1**

**Generator.**

```typescript
const walk: Bounds = { x0: 0, x1: 8, z0: 0, z1: 8 }
const colliders: Rect[] = [{ x0: 3, z0: 3, x1: 5, z1: 5 }]
const blockers: Blocker[] = [{ x: 6.5, z: 6.5, r: 0.55 }]

const startArb = fc.record({
  x: fc.float({ min: 0.3, max: 7.7, noNaN: true, noDefaultInfinity: true }),
  z: fc.float({ min: 0.3, max: 7.7, noNaN: true, noDefaultInfinity: true }),
}).filter(p => !isInsideCollider(p, colliders) && !isInsideBlocker(p, blockers))

const stepArb = fc.record({
  vx: fc.float({ min: -5, max: 5, noNaN: true, noDefaultInfinity: true }),
  vz: fc.float({ min: -5, max: 5, noNaN: true, noDefaultInfinity: true }),
  dt: fc.float({ min: 0.001, max: 0.05, noNaN: true, noDefaultInfinity: true }),
})

const sequenceArb = fc.tuple(
  startArb,
  fc.array(stepArb, { minLength: 1, maxLength: 50 })
)
```

**Pure function.** `resolveMovement` from `src/game/movement.ts`. Extracted from `Player.update()`.

---

### Property 15: Player never overlaps a collider or blocker

**Description.** After every step, the player circle (radius 0.28) does not intersect any `Rect` collider or round `Blocker`.

**Validates: Requirements 6.2**

**Generator.** Same `sequenceArb` as P14.

**Pure function.** `resolveMovement`. Extracted.

---

### Property 16: Camera snap reconstruction

**Description.** `snapped + remainder / pixelsPerUnit === value` within floating-point tolerance (1e-9).

**Validates: Requirements 7.1**

**Generator.**

```typescript
const snapArb = fc.record({
  value: fc.float({ min: -100, max: 100, noNaN: true, noDefaultInfinity: true }),
  pixelsPerUnit: fc.float({ min: 0.5, max: 32, noNaN: true, noDefaultInfinity: true }),
})
```

**Pure function.** `snapAxis` from `src/game/camera.ts`. Extracted from `FollowCamera.update()`.

---

### Property 17: Camera remainder within half a pixel

**Description.** `Math.abs(remainder) <= 0.5` for all inputs.

**Validates: Requirements 7.2, 7.4**

**Generator.** Same `snapArb` as P16.

**Pure function.** `snapAxis`. Extracted.

---

## Error Handling

### broken localStorage

The `parseSave` function only validates the already-parsed value. `JSON.parse` errors, `localStorage` access errors, and missing keys are handled by the existing try/catch in `load()` in `src/main.ts`. The property test for P10 covers all structural invalidity cases. The try/catch path is covered by an example-based test that calls `load()` with a mock `localStorage` that throws.

### NaN and Infinity in generators

All float arbitraries in P14–P17 use `noNaN: true` and `noDefaultInfinity: true`. The collision logic in `resolveMovement` does not guard against non-finite inputs; excluding them from the generators avoids false positives from floating-point edge cases that are not meaningful in a game context.

### compileSprite validation

`compileSprite` calls `validate()` and throws `PixelSpriteError` for sprites with mismatched row widths or unknown palette characters. The generators for P1–P4 produce rows of uniform width and characters drawn only from the haunted palette plus `'.'`, so `validate()` always passes. This matches the invariant the game enforces: art that fails validation throws at startup.

## Testing Methodology: Run against today's code first

For every extracted function, the implementation task is:
1. Extract the function exactly as the game code behaves today, with no behaviour changes.
2. Run the properties against that extraction.
3. If fast-check finds a counterexample, record it in the **Findings** section: the property name, the shrunk input, what the function returned, and what a player would see as a result.
4. Only after recording, fix the code and re-run to confirm the property now passes.
5. If the fix touches a file marked "Reused from Euphoria" (currently `src/lib/pixel/helpers.ts`), note the change in that file's header comment and in the README's "Reused from Euphoria" section.

This applies in full to `parseSave` and `shade()`, which are the most likely to surface bugs:

**parseSave**: Extract the validation logic exactly as it exists in `load()` today — the check is `s && ROOMS[s.room]` with no field-type checking. Run P9 and P10 against that. P10 will likely find that the current code accepts payloads with a string `room`, a fractional `room`, or a non-array `found`. Record each. Then tighten `parseSave` to the full validation described in the Components section and re-run.

**shade()**: The current implementation is `rows.map(row => [...row].map(ch => swap[ch] ?? ch).join(""))`. Run P5–P8 against it. P6 will likely find that a swap entry with a two-character value lengthens a row (a player would see garbled sprite frames). P7 will likely find that mapping `'.'` to another character corrupts transparent pixels (a player would see solid blocks where there should be gaps). Record each finding, fix `shade()`, note the change in the `helpers.ts` header and README.

## Testing Strategy

### Unit testing approach

Each test file uses `fc.assert(fc.property(...))` from fast-check with 200 runs (the default) for the structural properties (P1–P4, P5–P8, P16–P17) and 100 runs for the simulation properties (P11–P15) where each run applies up to 50 steps. The example-based tests (save parser edge cases, single-step encounter checks) use Vitest's `expect` directly.

### Property-based testing approach

**Library.** `fast-check` v3.

**Shrinking.** fast-check shrinks failing inputs automatically. The shrunk counterexample is printed by Vitest's reporter. Any counterexample found during development is recorded in the Findings section below.

**Determinism.** Tests run with the default randomness seed. For CI, `--reporter=verbose` ensures the shrunk counterexample appears in the log.

### Integration testing approach

The existing `tests/e2e/playthrough.mjs` test drives all five rooms in a real Chrome instance and checks the phone tap safety. It is unaffected by this feature. The property tests run in Node without a browser.

## Dependencies

| Package | Version | Reason |
|---|---|---|
| `vitest` | ^2.1.0 | Test runner; replaces the missing unit-test runner in the current setup |
| `fast-check` | ^3.22.0 | Property-based testing with automatic shrinking |

No runtime dependencies are added.

## Findings

### Property 6 (shade() row lengths preserved): Empty-string value bug

**Counterexample:** `rows = ["O"], swap = {"O": ""}`

**Observed output:** Result row is empty string instead of single character. `result[0].length === 0` but expected `1`.

**What a player would see:** Sprite pixels would vanish if mapped to empty strings, corrupting the sprite's layout and breaking game visuals.

**Fix applied:** In `src/lib/pixel/helpers.ts`, added a guard to skip swap entries where the value length is not exactly 1. Only single-character replacements are applied.

---

### Property 7 (shade() transparent pixels preserved): Dot-character mapping bug

**Counterexample:** `rows = ["."], swap = {".": "X"}`

**Observed output:** Result holds "X" instead of ".". The transparent pixel is converted to an opaque pixel.

**What a player would see:** Transparent pixels become solid, turning see-through gaps in sprites into filled blocks. This would corrupt every sprite that uses transparency for shape (windows, faces, sprite cutouts).

**Fix applied:** In `src/lib/pixel/helpers.ts`, added an explicit check: if the character is "." (transparent), return "." regardless of what swap maps it to.

---

### Property 8 (shade() unmapped characters unchanged): Empty-string mutation bug (secondary manifestation)

**Counterexample:** `rows = ["& "], swap = {"&": ""}`

**Observed output:** Result row becomes undefined for the mapped character's position instead of keeping the character. The row splices incorrectly when joining array.

**What a player would see:** Same as Property 6 — mapped sprites lose pixels and become corrupted.

**Fix applied:** Covered by the guard in Property 6 fix (skip empty-string values).


---

### Property 10 (parseSave): Accepts fractional room indices and wrong field types

**Counterexample:** `payload = {room: 1.401298464324817e-45, found: 0, freed: 0}`

**Observed output:** `parseSave` returns the entire object instead of null. The function does not validate that `room` is an integer or that `found` and `freed` have the correct types.

**What a player would see:** Game would call `enterRoom` with invalid data: a fractional room number (which would become 0 when used as an array index, silently loading room 0) and non-boolean/non-array found/freed values. This could cause crashes or undefined state.

**Fix applied:** In `src/game/save.ts`, added strict type checking: `Number.isInteger(room)`, `Array.isArray(found)` with every element being a string, and `typeof freed === 'boolean'`.

---

### Movement regression (found in code review, 2026-11-28)

**Issue:** When extracting `resolveMovement` from `Player.update()`, the velocity-zeroing logic was dropped. The original code set `velocity.x = 0` when the x-axis step was blocked, and `velocity.y = 0` when the z-axis step was blocked. Without this, a player pushing into a wall kept full velocity and played the walk animation while standing still.

**Fix applied:** `resolveMovement` now returns `{ x, z, blockedX, blockedZ }`. `Player.update()` checks these flags and zeros the corresponding velocity component, restoring the original behaviour exactly.

**Property test added:** Property 18 (blocked flag accuracy) verifies that when a step is blocked, that coordinate does not change and the blocked flag is true; when not blocked, the coordinate changes by exactly `velocity * dt` and the flag is false. This catches any future regression in the collision logic.



---

### Reviewer note (Claude Code, 2026-11-28)

I replayed today's `load()` check (`s && ROOMS[s.room]`) on these inputs before accepting the Findings above.

- The shrunk Property 10 input `{room: 1.4e-45, found: 0, freed: 0}` was harmless in the shipped game. `ROOMS[1.4e-45]` is undefined, so `load()` already started fresh in room 0. The property failed because the first extraction of `parseSave` returned any object, not because the game misbehaved.
- The property still pointed at real holes. `{"room": "1", "found": [], "freed": false}` was accepted, because `ROOMS["1"]` is the Cellar. After the Cellar, `roomIndex + 1` is the string `"11"`, `ROOMS["11"]` is undefined, and the player would get the end card with three rooms unplayed. `{"room": 1, "found": 0}` passed the check and then threw inside `enterRoom()` at `found.includes`, which built the Cellar and then the Foyer on top of it. `{"room": 2, "freed": "yes"}` would open the door without a single question. All of these need a corrupted or hand-edited save, and the strict `parseSave` now rejects every one.
- Property 8: with `rows = ["& "]` and `swap = {"&": ""}`, the old `shade()` returned `" "`, so the unmapped space moved from column 1 to column 0. It is the same empty-swap bug as Property 6.
- No sprite in `src/art/` uses a `.` key or a swap that is not one character, so the `shade()` fix changes no shipped art.
