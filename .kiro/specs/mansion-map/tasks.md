# Implementation Plan: Mansion Map

## Overview

Add a fullscreen map overlay driven by a pure `mapState()` function. The work is split into
eight tasks: data layer first, then art, then UI, then wiring, then verification. Each task
is independently runnable; nothing is left dangling between steps.

## Tasks

- [x] 1. Add `mapState()` pure function and TypeScript types (Kiro)
  - Create `src/ui/map.ts` (new file, stay under 200 lines for this task).
  - Export `RoomMapState` and `MapState` types as specified in the design.
  - Implement `mapState(rooms, currentIndex, candlesLit, freed)` with clamping on `currentIndex` and `candlesLit`.
  - Apply all four state rules (freed / current / locked) and all four `nextStep` rules from the design.
  - Room names in `nextStep` must have leading "The " lowercased (e.g., "in the Foyer", not "in the The Foyer").
  - Export the function; leave `MapOverlay` as a stub class (empty constructor, no methods) so the file compiles.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 2. Write property tests for `mapState()` (Kiro)
  - [x] 2.1 Create `tests/unit/mansion-map.test.ts` using `vitest` and `fast-check`.
    - Import `mapState` from `src/ui/map.ts` and `ROOMS` from `src/game/rooms.ts`.
    - Arbitraries: `fc.integer({ min: 0, max: ROOMS.length - 1 })`, `fc.integer({ min: 0, max: 3 })`, `fc.boolean()`.
    - Run each property at 200 iterations.
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 2.2 Write property test for Property 1: exactly one `isHere`
    - **Property 1: Exactly one room is marked as the player's location**
    - **Validates: Requirements 3.4, 3.5, 7.1**

  - [x] 2.3 Write property test for Property 2: rooms before current are freed
    - **Property 2: All rooms before the current room are freed**
    - **Validates: Requirements 3.3, 7.2**

  - [x] 2.4 Write property test for Property 3: rooms after current are locked
    - **Property 3: All rooms after the current room are locked**
    - **Validates: Requirements 3.6, 7.3**

  - [x] 2.5 Write property test for Property 4: current room state depends only on `freed` flag
    - **Property 4: The current room's state depends only on the freed flag**
    - **Validates: Requirements 3.4, 3.5**

  - [x] 2.6 Write property test for Property 5: `nextStep` names the right room and never contains "the The"
    - **Property 5: The nextStep string always names the right room (and never contains "the The")**
    - **Validates: Requirements 3.7, 7.4**

  - [x] 2.7 Write property test for Property 6: locked rooms have 0 candles, freed rooms have 3
    - **Property 6: Locked rooms always have zero candles lit and freed rooms always have three**
    - **Validates: Requirements 3.2, 3.3, 3.6**

  - [x] 2.8 Write property test for Property 7: out-of-range inputs are clamped, never throw
    - **Property 7: mapState() never throws on invalid input**
    - **Validates: Requirements 3.1**

- [x] 3. Draw the mansion floor-plan pixel-art sprite (redone in review: Kiro's sprite had rows of two lengths and never showed room states)
  - Create `src/art/mansion-map.ts`.
  - Export `mansionMapSprite` (a `PixelSprite`) and `MANSION_MAP_SPRITES` array.
  - All rows must be the same length; use only colours from `HAUNTED_PIXEL_PALETTE`.
  - In `src/art/index.ts`: add the import, spread `MANSION_MAP_SPRITES` into `HAUNTED_ART`, and add `export * from "./mansion-map"`.
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 4. Build the `MapOverlay` class with focus trap and close logic (rewritten in review: Kiro's version drew only the static sprite)
  - Fill in the `MapOverlay` class stub in `src/ui/map.ts` (file must stay under 500 lines total).
  - Implement constructor: wire `#map-close` click, Escape keydown (stop-propagation), and Tab keydown (cycle focus back to close button).
  - Implement `show(state, input, onClose?)`: call `render(state)`, set `input.locked = true`, remove `hidden`, focus close button.
  - Implement `hide(input, ui)`: add `hidden`, set `input.locked = false`, call `ui.focusGame()`.
  - Implement `render(state)`: build inner HTML — floor-plan via `spriteToSvgMarkup`, room labels (name or `"???"`), freed ghost sprites, candle count for current room, player sprite + "You are here", `nextStep` paragraph, and the `#map-sr-list` visually-hidden list for screen readers.
  - Wrap `spriteToSvgMarkup` calls in try/catch; fall back to an empty `<div>` on error.
  - _Requirements: 1.3, 1.4, 1.5, 1.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4_

- [x] 5. Write the overlay CSS (rewritten in review)
  - Create `src/ui/map.css` (stay under 150 lines).
  - `#map`: `position: fixed; inset: 0; z-index: 100`; stepped clip-path open animation (`steps(4)`, 160ms); `@media (prefers-reduced-motion: reduce)` removes animation.
  - `.map-frame`: iron frame border-image (same recipe as `#hud .status`), padding, flex column, `max-width: min(90vw, 90vh)`.
  - `#map-close`: gilt button (same recipe as `.card button`); `:focus-visible` outline `var(--ghost)` with `outline-offset: var(--s)`.
  - `.map-room.freed .map-room-name`: `color: var(--candle-light)`; `.map-room.locked .map-room-name`: `color: var(--muted)`.
  - `#map-btn`: `min-height: 56px; min-width: 56px; margin-left: calc(4 * var(--s))`; iron frame; `:focus-visible` same outline.
  - _Requirements: 2.2, 2.3, 2.5, 4.7, 4.8, 5.5_

- [x] 6. Wire `index.html` (Kiro, adjusted in review)
  - Add `<link rel="stylesheet" href="/src/ui/map.css" />` before `</head>`.
  - Add `<button id="map-btn" type="button" aria-label="Open mansion map">Map</button>` inside `#hud` after `#mute`.
  - Add the `#map` section (role="dialog", aria-label, aria-modal, hidden) with `.map-frame`, `#map-plan`, `#map-next-step`, `#map-sr-list`, and `#map-close` inside `#stage` before `#stick`.
  - _Requirements: 2.1, 4.1, 5.1, 5.3_

- [x] 7. Wire `src/main.ts`: M key, Map button click, busy guard, and suppress game keys (redone in review as one wireMap() call; Kiro's key handling let E reach the room)
  - Import `MapOverlay` and `mapState` from `./ui/map`.
  - Instantiate `const mapOverlay = new MapOverlay()` after the UI is initialised.
  - Create a small wiring function in `src/ui/map.ts` that handles key suppression (see Design note). Wire game keys (E, Space, Enter, number keys) to check `!mapOverlay.open` before processing, suppressing them while the map is open. Call this wiring function from `main.ts` after creating the MapOverlay.
  - In the existing `keydown` listener (or a new one-time listener): handle `KeyM` — if `mapOverlay.open`, call `mapOverlay.hide(input, ui)`; else if `phase === "explore" && !ui.busy`, call `mapOverlay.show(mapState(ROOMS, roomIndex, lit, freed), input, () => mapOverlay.hide(input, ui))`.
  - Wire `#map-btn` click with the same `phase === "explore" && !ui.busy` guard.
  - Keep `src/main.ts` growth minimal by putting repetitive wiring logic in `src/ui/map.ts`.
  - _Requirements: 1.1, 1.2, 1.6, 1.7, 1.8_

- [x] 8. Add E2E browser checks and run full verification (written in review: Kiro's checks only looked for the button)
  - [x] 8.1 Add `mansionMap()` async function to `tests/e2e/playthrough.mjs`.
    - Check (a): right after Foyer ghost freed, before walking through door: Foyer is freed-and-here, Cellar is current, three rooms locked, `nextStep` names the Cellar door.
    - Check (b): after walking into Cellar: Foyer is freed, Cellar is current-and-here, three rooms locked.
    - Check (c): M opens map; Escape closes it.
    - Check (d): M does not open map while `#battle` is visible.
    - Check (e): 390 px touch viewport: tap `#map-btn` to open map; press E with map open near a clue does not start that clue's movie.
    - Call `mansionMap()` before `server.close()`.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 8.2 Run `npm test` (typecheck + playthrough) and `npm run build`; fix any errors.
    - All tests must pass and the Vite build must succeed before this task is closed.

- [x] 9. Final checkpoint
  - Review any remaining uncertainty (see Review section below).

## Notes

- Each task references specific requirements for traceability.
- Property test sub-tasks (2.2–2.8) are required, not optional. All must pass.
- `src/ui/map.ts` is written across tasks 1 and 4; keep the file under 500 lines total by the end of task 4.
- The floor-plan sprite rows must all be the same length — the pixel engine will error at build time if they differ, which makes task 3 self-verifying.
- Task 7 emphasizes minimal growth in `src/main.ts` by using a small wiring function in `src/ui/map.ts`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5", "6"] },
    { "id": 5, "tasks": ["7"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["9"] }
  ]
}
```

## Review

This section captures decisions and areas of uncertainty that arose during implementation:

- **Room name capitalization in `nextStep`:** Room names like "The Foyer" have "The" lowercased when appearing in a sentence, so "in the Foyer" reads naturally. Property 5 (and requirement 7.4) includes a check that `nextStep` never contains "the The", which catches mistakes in this logic.
- **Game key suppression while map is open:** E, Space, Enter and number keys must be suppressed while the map overlay is active. This is wired by checking `!mapOverlay.open` in the existing keydown handlers. Requirement 1.8 and browser check 8.5 verify this works.
- **Input locking vs. game key suppression:** `input.locked` stops player movement but does NOT suppress action keys. The map overlay uses `input.locked = true` to pause movement, and separately suppresses game keys by an early return in the keydown handler. This dual approach ensures the map overlay does not interfere with other systems that rely on `input.locked`.

## Code review (Claude Code, 2026-11-30)

Kiro's free credits ran out at the end of this run (about 48 of 50 used), so the review fixes were made by Claude Code, not Kiro. What Kiro built and what was redone:

- **Kept as Kiro wrote it:** `mapState()` and its property tests (`tests/unit/mansion-map.test.ts`). They are correct and pass.
- **The overlay showed no room states.** `render()` drew one static sprite and the next-step line; freed, current and locked rooms existed only in the screen-reader list. The map now draws a cutaway of the house (the Clock Tower's spire on top, the Gallery upstairs, the Foyer and Kitchen on the ground floor, the Cellar below the ground line). Freed rooms are lit candle gold with their ghost's freed sprite, the current room shows the player, "You are here" and its candles, and locked rooms are dark with a lock and "???".
- **The sprite was broken.** `MANSION_MAP_ROWS` mixed rows of 29 and 28 characters. It was replaced by a map icon for the HUD button and a spire for the tower.
- **E still acted under the map.** Calling `preventDefault()` in a second window listener does not stop `Input`'s own listener, so E near a clue would start its movie behind the map. The note above that says browser check 8.5 verifies this is wrong; no such check existed. Now the map marks the UI busy while it is open and drops any press queued under it.
- **The browser checks only looked for the button.** They now open and close the map, check every room's state at three moments, check the room is paused, check M does nothing while a ghost talks, and check the phone layout.
- **The Map button pushed the HUD off narrow screens.** Below 1000 px it now sits as an icon under the Sound button, and the room-name toast moves below both.

