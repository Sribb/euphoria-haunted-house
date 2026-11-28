# Requirements Document

## Introduction

This feature adds property-based tests for Euphoria Haunted House using Vitest and fast-check.
The game already has an end-to-end playthrough test; this feature adds a `tests/unit/` suite that
exercises six correctness properties identified in `.kiro/steering/tech.md`: sprite mesher coverage,
`shade()` purity, room progress rules, encounter fairness, player collision, and camera snap.

Where a rule lives inside code that also touches the DOM or WebGL, the smallest pure function needed
to exercise it is extracted into a testable helper. The game behaviour is kept identical. If a
property finds a real bug, the shrunk counterexample is recorded under a "Findings" heading in
`design.md`, the bug is fixed in the smallest way, and the test that caught it is kept.

The test suite is wired into the project as an `npm run test:unit` script (Vitest in run mode) and
run between the typecheck and the existing e2e test when `npm test` is invoked.

## Glossary

- **Mesher**: The greedy-meshing algorithm in `src/lib/pixel/compile.ts` that converts ASCII sprite
  rows into a minimal set of non-overlapping `PixelRect` objects.
- **PixelSprite**: The `PixelSprite` interface from `src/lib/pixel/types.ts`. A sprite is ASCII rows
  plus an optional palette map. Width and height are derived from the rows, never declared separately.
- **PixelRect**: A rectangle `{ x, y, w, h, fill }` emitted by the Mesher. `fill` is a hex colour.
- **CompiledSprite**: The object returned by `compileSprite`: `{ width, height, rects: PixelRect[] }`.
- **Transparent pixel**: A pixel whose character is `.` (the `TRANSPARENT` constant from
  `src/lib/pixel/palette.ts`).
- **shade()**: The helper in `src/lib/pixel/helpers.ts` that derives a new frame by swapping palette
  characters. It takes a `rows` array and a `swap` map and returns a new `rows` array.
- **RoomState**: The in-memory progress object used by `src/main.ts`: `{ lit: number, freed: boolean,
  found: string[] }`. `lit` counts candles lit (0 to 3). `freed` is true once the ghost's unrest
  reaches zero. `found` lists the IDs of discovered clues.
- **SavePayload**: The object written to and read from `localStorage`:
  `{ room: number, found: string[], freed: boolean }`.
- **Encounter**: The question sequence in `src/main.ts`'s `encounter()` function. A queue of
  `Question` objects is worked through; a correct answer removes the question, a wrong answer
  re-queues it at the back. The encounter ends only when the queue is empty.
- **Question**: The `Question` type from `src/game/room.ts`:
  `{ prompt, options, correct, right, wrong }`.
- **Unrest**: The count of questions still not answered correctly. Starts at `questions.length`,
  decrements on each correct answer, reaches zero when all questions have been answered right once.
- **Collider**: An axis-aligned rectangle `{ x0, z0, x1, z1 }` from `Room.colliders`. The player
  (radius `RADIUS = 0.28`) must not overlap any collider or leave `Room.bounds`.
- **Bounds**: The `{ x0, x1, z0, z1 }` rectangle from `Room.bounds`. The player centre must stay
  inside it at all times.
- **FollowCamera**: The class in `src/game/camera.ts` that follows the player, snaps its position to
  the pixel grid, and reports the sub-pixel remainder.
- **UNIT_PX**: The pixels-per-world-unit constant from `src/game/look.ts`. Used by `FollowCamera`
  to compute the snap grid.
- **Remainder**: The `FollowCamera.remainder` vector. It holds the sub-pixel offset left over after
  snapping, in low-resolution pixels.
- **TestRunner**: The Vitest test runner configured via `vitest.config.ts`.
- **fast-check**: The property-based testing library added as a dev dependency.

## Requirements

### Requirement 1: Test infrastructure

**User Story:** As a developer, I want a Vitest and fast-check test suite wired into `npm test`, so
that property-based tests run automatically alongside the typecheck and e2e test.

#### Acceptance Criteria

1. THE TestRunner SHALL execute all files matching `tests/unit/**/*.test.ts`.
2. WHEN `npm run test:unit` is run, THE TestRunner SHALL execute all unit tests once and exit with
   code 0 if every test passes, or a non-zero code if any test fails.
3. WHEN `npm test` is run, THE TestRunner SHALL run after `npm run typecheck` and before
   `npm run test:e2e`.
4. THE project SHALL list `vitest` and `fast-check` as devDependencies in `package.json`.
5. THE TestRunner SHALL resolve imports of `src/` modules without a browser or DOM environment,
   because the properties under test are pure functions that do not touch the DOM or WebGL.
6. IF `fast-check` shrinks a failing input, THE TestRunner SHALL report the shrunk counterexample
   in its output.

### Requirement 2: Sprite mesher coverage

**User Story:** As a developer, I want a property test for the Mesher, so that I can be confident
the greedy-meshing algorithm covers every non-transparent pixel exactly once and assigns a single
colour to each rectangle.

#### Acceptance Criteria

1. WHEN `compileSprite` is called with any valid `PixelSprite`, THE Mesher SHALL emit rectangles
   whose union covers exactly the set of non-transparent pixels in the sprite's rows.
2. WHEN `compileSprite` is called with any valid `PixelSprite`, THE Mesher SHALL emit no two
   rectangles that overlap (share at least one pixel position).
3. WHEN `compileSprite` is called with any valid `PixelSprite`, each emitted `PixelRect` SHALL
   contain only pixels of one colour (all pixel characters in the rectangle map to the same palette
   entry).
4. THE CompiledSprite returned by `compileSprite` SHALL have `width` and `height` equal to the
   number of characters in `rows[0]` and the number of rows, respectively.
5. WHEN a sprite is entirely transparent, THE Mesher SHALL emit zero rectangles.

### Requirement 3: shade() purity

**User Story:** As a developer, I want a property test for `shade()`, so that I can be confident
it never accidentally changes a sprite's dimensions or erases transparent pixels.

#### Acceptance Criteria

1. WHEN `shade(rows, swap)` is called with any `rows` array and any `swap` map (including maps
   whose keys or values are `"."`, and maps whose values are multi-character strings or empty
   strings), THE `shade()` helper SHALL return a new array with the same number of rows as the
   input.
2. WHEN `shade(rows, swap)` is called with any `rows` array and any `swap` map, THE `shade()`
   helper SHALL return rows where each row has the same length as the corresponding input row.
3. WHEN `shade(rows, swap)` is called with any `rows` array and any `swap` map, THE `shade()`
   helper SHALL preserve every transparent pixel: any position that held `"."` in the input SHALL
   hold `"."` in the output, regardless of what `swap` maps `"."` to.
4. WHEN `shade(rows, swap)` is called with a `swap` map that does not mention a character, THE
   `shade()` helper SHALL leave that character unchanged.
5. IF any of 3.1–3.3 fail because the current implementation of `shade()` does not guard
   transparent pixels or multi-character values, that failure IS a finding: the shrunk
   counterexample SHALL be recorded in `design.md` under "Findings", `shade()` in
   `src/lib/pixel/helpers.ts` SHALL be fixed to enforce the rule, and the fix SHALL be noted in
   the file header and in the README's "Reused from Euphoria" section because that file is marked
   as reused from Euphoria.

### Requirement 4: Room progress rules

**User Story:** As a developer, I want property tests for the room progress rules, so that I can be
confident the core loop invariants hold for any combination of clue discovery and question answers.

#### Acceptance Criteria

1. WHILE fewer than three clues have been found, THE Game SHALL prevent the player from starting
   the encounter (the `tooSoon` branch fires rather than `encounter()`).
2. WHILE unrest is greater than zero, THE Game SHALL keep the encounter running and SHALL NOT set
   `freed` to `true`.
3. WHEN unrest reaches zero, THE Game SHALL set `freed` to `true` and SHALL NOT return to the
   encounter.
4. THE Game SHALL not unlock room `N + 1` until room `N`'s ghost has been freed (the door does not
   open and `leaveRoom()` is not called until `freed` is `true`).
5. WHEN a valid `SavePayload` is written and then read back, THE save parser SHALL reconstruct a
   `RoomState` whose `room`, `found`, and `freed` fields are identical to the values that were
   saved (round-trip fidelity).
6. IF `localStorage` is blocked or contains data that is not valid JSON, THE save parser SHALL
   return `null` (starting fresh at room 0) without throwing.
7. IF `localStorage` contains a JSON value that is not a `SavePayload` object (the value is
   `null`, a number, an array, or a string), THE save parser SHALL return `null`.
8. IF `localStorage` contains a JSON object where `room` is not a non-negative integer (it is a
   string, a fraction, negative, or missing), `found` is not an array of strings (it is `null`,
   a number, or an array that contains non-strings), or `freed` is not a boolean, THE save parser
   SHALL return `null`.
9. THE save parser SHALL be extracted as a pure function `parseSave(raw: unknown): SavePayload | null`
   so it can be tested without `localStorage` or the DOM.

### Requirement 5: Encounter fairness

**User Story:** As a developer, I want a property test for the encounter queue, so that I can be
confident every missed question comes back and the encounter ends only when all questions have been
answered correctly.

#### Acceptance Criteria

1. WHEN a player answers a question incorrectly, THE Encounter SHALL re-add that question to the
   back of the queue before moving on.
2. WHEN a player answers a question correctly, THE Encounter SHALL remove it from the queue and
   SHALL NOT re-add it.
3. WHEN the queue becomes empty, THE Encounter SHALL end and unrest SHALL equal zero.
4. WHEN the encounter is driven by a generated script — a list of questions, and for each
   question the number of times it is missed before being answered correctly — THE Encounter SHALL
   take exactly `(number of questions + total misses)` turns and SHALL end with unrest equal to zero.
5. FOR every generated script, each question SHALL be answered correctly exactly once across the
   whole encounter.
6. THE same question SHALL NOT appear twice in a row in the queue unless it is the only question
   remaining, because a wrong answer on a two-option question would otherwise reveal the correct
   answer immediately on the very next turn. (This rule is explained in the comment at the
   `encounter()` function in `src/main.ts`.)

### Requirement 6: Player collision

**User Story:** As a developer, I want a property test for the player movement and collision
resolution, so that I can be confident the player never ends up inside a collider or outside the
room bounds, regardless of input sequence or frame timing.

#### Acceptance Criteria

1. FOR ALL starting positions inside `Room.bounds` and not overlapping any collider or blocker,
   and for all sequences of movement inputs and frame delta-time values, THE Player SHALL remain
   inside `Room.bounds` after every step.
2. FOR ALL such sequences, THE Player SHALL not overlap any `Rect` in `Room.colliders` or any
   `Blocker` (a circle with centre `{x, z}` and radius `r`) in the round-blocker list (the player
   circle of radius `RADIUS = 0.28` must not intersect any rectangle or circle collider).
3. WHEN the player would move into a collider along one axis, THE Player SHALL slide along the
   collider boundary on the other axis if that axis is clear, rather than stopping completely.
4. THE Player position SHALL be updated independently for the x-axis and the z-axis, so that a
   collision on one axis does not prevent movement on the other.
5. WHERE the collision logic is coupled to `THREE.Vector3` or `Billboard`, THE smallest pure
   function that expresses the collision rule SHALL be extracted into a testable form without
   changing the game's behaviour.

### Requirement 7: Camera snap

**User Story:** As a developer, I want a property test for the camera snap calculation, so that I
can be confident the snapped position plus the remainder exactly reconstructs the unsnapped position
and that the remainder is always within half a pixel.

#### Acceptance Criteria

1. FOR ALL unsnapped camera positions and zoom values, the snapped position plus the remainder SHALL
   exactly equal the unsnapped position along both screen axes (right and up), within floating-point
   tolerance.
2. FOR ALL unsnapped camera positions and zoom values, each component of the Remainder SHALL have
   absolute value less than or equal to 0.5 low-resolution pixels.
3. WHERE the snap calculation is coupled to `THREE.OrthographicCamera` or DOM state, THE smallest
   pure function that performs the grid snap and returns both the snapped value and the remainder
   SHALL be extracted into a testable form without changing the game's behaviour.
4. WHEN the zoom changes, THE snap grid SHALL scale with `UNIT_PX * zoom`, so that the remainder
   stays within half a pixel at any zoom level.
