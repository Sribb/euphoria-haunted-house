# Design Document: Mansion Map

## Overview

The mansion map is a fullscreen overlay that shows the player where they are in the five-room
haunted house and what to do next. It is driven by a pure `mapState()` function that converts
the current game state into a plain data record. The overlay reads that record to render the
floor plan, room labels, candle count, and a next-step sentence.

The feature touches six files: one new art file, one new UI module, one new CSS file, two
modified files (`index.html` and `src/main.ts`), and one new test file.

---

## Architecture

```
src/main.ts
  │  keydown "KeyM" / map-btn click
  │  calls openMap(input, currentState) / closeMap(ui)
  ▼
src/ui/map.ts
  │  MapOverlay class
  │  mapState() pure function
  │  initMap() wires DOM once
  │  openMap() builds MapState, renders, shows panel
  │  closeMap() hides panel, restores focus
  ▼
src/art/mansion-map.ts
  │  mansionMapSprite: PixelSprite
  │  compiled once by HAUNTED_ART pipeline
  ▼
src/ui/map.css
  │  #map overlay, iron frame, gilt close button,
  │  stepped clip-path animation, reduced-motion fallback
```

---

## Components and Interfaces

### `MapOverlay` class (`src/ui/map.ts`)

```typescript
export class MapOverlay {
  constructor()
  get open(): boolean
  show(state: MapState, input: Input, onClose?: () => void): void
  hide(input: Input, ui: UI): void
}
```

- `show` renders the overlay, locks `input`, moves focus to the Close button.
- `hide` hides the overlay, unlocks `input`, calls `ui.focusGame()`.
- The close button, Escape key, and the Tab focus trap are all wired in the constructor.

### `mapState()` pure function (`src/ui/map.ts`)

```typescript
export function mapState(
  rooms: RoomScript[],
  currentIndex: number,
  candlesLit: number,
  freed: boolean,
): MapState
```

No side effects. All inputs are clamped before use. Used by `main.ts` and by property tests.

### `mansionMapSprite` (`src/art/mansion-map.ts`)

```typescript
export const mansionMapSprite: PixelSprite  // floor plan sprite
export const MANSION_MAP_SPRITES: PixelSprite[]  // added to HAUNTED_ART
```

### `src/main.ts` additions

```typescript
const mapOverlay = new MapOverlay();

// keydown handler (M key)
// map-btn click handler
```

Both handlers check `phase === "explore" && !ui.busy` before calling `mapOverlay.show(...)`.
Both handlers also suppress other game keys while the map is open.

### `index.html` additions

- `<link rel="stylesheet" href="/src/ui/map.css" />` in `<head>`
- `<button id="map-btn">` inside `#hud` after `#mute`
- `<section id="map" role="dialog" aria-label="Mansion map" aria-modal="true" hidden>` in `#stage`

---

## Data Models

### `RoomMapState`

```typescript
export type RoomMapState = {
  name: string;             // from RoomScript.name, with leading "The " lowercased in sentences
  state: "freed" | "current" | "locked";
  candlesLit: number;       // 0–3; 3 for freed, 0 for locked, actual for current
  isHere: boolean;
  ghostFreedSprite: PixelSprite;  // from RoomScript.ghost.freed
};
```

### `MapState`

```typescript
export type MapState = {
  rooms: RoomMapState[];    // length === ROOMS.length, one entry per room, in order
  nextStep: string;
};
```

### `mapState()` signature

```typescript
export function mapState(
  rooms: RoomScript[],
  currentIndex: number,
  candlesLit: number,
  freed: boolean,
): MapState
```

**Rules for `rooms[i].state`:**
- `i < currentIndex` → `"freed"`, `isHere: false`, `candlesLit: 3`
- `i === currentIndex && freed` → `"freed"`, `isHere: true`, `candlesLit: 3`
- `i === currentIndex && !freed` → `"current"`, `isHere: true`, `candlesLit: candlesLit`
- `i > currentIndex` → `"locked"`, `isHere: false`, `candlesLit: 0`

**Rules for `nextStep`:**
- Current room is `"current"` and `candlesLit < 3`: `"Next: light the three candles in the Foyer."` (the room name with leading "The " lowercased)
- Current room is `"current"` and `candlesLit === 3`: `"Next: face the ghost in the Cellar."` (the room name with leading "The " lowercased)
- Current room is `"freed"` and a next room exists: `"Next: walk through the open door to the Clock Tower."` (the next room name with leading "The " lowercased)
- All rooms are `"freed"` (no next room): `"Every ghost is at peace."`

---

## Files

### `src/art/mansion-map.ts` (new)

Exports one sprite and one array.

```typescript
import { s } from "../lib/pixel/helpers";
import type { PixelSprite } from "../lib/pixel/types";

// Floor plan: five rooms joined by doorways, left to right, in ROOMS order.
// All rows must be the same length. Palette-only colours from HAUNTED_PIXEL_PALETTE.
export const mansionMapSprite: PixelSprite = s(
  "mansion-map",
  "Mansion floor plan",
  ["map"],
  "Schematic of all five rooms.",
  MANSION_MAP_ROWS,
);

export const MANSION_MAP_SPRITES: PixelSprite[] = [mansionMapSprite];
```

Wired into `src/art/index.ts`:
- Add `import { MANSION_MAP_SPRITES } from "./mansion-map";`
- Spread `...MANSION_MAP_SPRITES` into `HAUNTED_ART`
- Add `export * from "./mansion-map";`

The sprite is drawn entirely in `HAUNTED_PIXEL_PALETTE` characters. All rows in
`MANSION_MAP_ROWS` must be the same length (the type system cannot enforce this, but the
renderer will throw a clear error if they differ).

---

### `src/ui/map.ts` (new)

Maximum 200 lines. Exports four named items: `MapState`, `RoomMapState`, `mapState`, `MapOverlay`.

```typescript
import { spriteToSvgMarkup } from "../lib/pixel/svg";
import type { RoomScript } from "../game/room";
import type { Input } from "../game/input";
import type { UI } from "./ui";
// ... (mansionMapSprite, PLAYER_SPRITES from art)

export type RoomMapState = { ... };   // as above
export type MapState = { ... };       // as above
export function mapState(...): MapState { ... }

export class MapOverlay {
  private el: HTMLElement;
  private closeBtn: HTMLButtonElement;
  private isOpen = false;

  constructor() {
    this.el = document.getElementById("map")!;
    this.closeBtn = this.el.querySelector("#map-close") as HTMLButtonElement;
    this.closeBtn.addEventListener("click", () => this._close());
    this.el.addEventListener("keydown", (e) => {
      if (e.code === "Escape") { e.stopPropagation(); this._close(); }
      if (e.code === "Tab") { e.preventDefault(); this.closeBtn.focus(); }
    });
  }

  get open() { return this.isOpen; }

  /** Renders the current state and shows the overlay. Locks input. */
  show(state: MapState, input: Input): void { ... }

  /** Hides the overlay. Restores input and returns focus to #view. */
  hide(input: Input, ui: UI): void { ... }

  private _close(): void { /* dispatches to whoever called show, via callback set in show() */ }
  private render(state: MapState): void { ... }
}
```

**`render(state)`** builds the overlay's inner HTML from `state`:
- Displays `mansionMapSprite` via `spriteToSvgMarkup`, scaled to the largest whole-number
  multiple of `--s` (2 px) that fits `min(90vw, 90vh)`.
- For each `RoomMapState`, renders:
  - `state === "freed"` or `"current"`: the room name; `state === "locked"`: `"???"`
  - `state === "freed"`: the freed ghost sprite via `spriteToSvgMarkup` at scale 2
  - `state === "current"`: candle count indicator (a row of `<i>` elements matching
    the HUD's pattern, 0–3 lit)
  - `isHere === true`: the player sprite at scale 2 and the text `"You are here"`
- Renders `state.nextStep` in a `<p id="map-next-step">` beneath the floor plan.
- Populates `#map-sr-list`, the visually hidden `<ul>` for screen readers, with one
  `<li>` per room: `"<name>: <state>, <candlesLit> candles lit"` (or the locked text).

**`show(state, input)`:**
1. Calls `render(state)`.
2. Sets `input.locked = true`.
3. Sets `this.isOpen = true`.
4. Removes `hidden` from `this.el`.
5. Focuses `this.closeBtn`.

**`hide(input, ui)`:**
1. Adds `hidden` to `this.el`.
2. Sets `this.isOpen = false`.
3. Sets `input.locked = false`.
4. Calls `ui.focusGame()`.

---

### `index.html` changes

Add before `</head>`:
```html
<link rel="stylesheet" href="/src/ui/map.css" />
```

Add inside `<header id="hud">`, after `<button id="mute">`:
```html
<button id="map-btn" type="button" aria-label="Open mansion map">Map</button>
```

Add inside `<div id="stage">`, after the existing sections but before `<div id="stick">`:
```html
<section id="map" role="dialog" aria-label="Mansion map" aria-modal="true" hidden>
  <div class="map-frame">
    <div id="map-plan" aria-hidden="true"></div>
    <p id="map-next-step"></p>
    <ul id="map-sr-list" class="sr-only" aria-label="Room progress"></ul>
  </div>
  <button id="map-close" type="button">Close map</button>
</section>
```

---

### `src/ui/map.css` (new)

Maximum 150 lines. Key rules:

```css
#map {
  position: fixed; inset: 0; z-index: 100;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: rgba(7, 5, 12, 0.92);
  clip-path: inset(50% 0 50% 0);
  animation: map-open 160ms steps(4) forwards;
}
@keyframes map-open { to { clip-path: inset(0); } }
@media (prefers-reduced-motion: reduce) {
  #map { animation: none; clip-path: inset(0); }
}

.map-frame {
  /* iron frame: same recipe as #hud .status */
  border: calc(11 * var(--s)) solid transparent;
  border-image: url("../../assets/third-party/fantasy-ui-borders/haunted/frame-iron.png")
    11 fill / calc(11 * var(--s)) stretch;
  background: none; image-rendering: pixelated;
  padding: calc(4 * var(--s));
  display: flex; flex-direction: column; align-items: center; gap: calc(4 * var(--s));
  max-width: min(90vw, 90vh);
}

#map-next-step {
  font-size: var(--t-body); color: var(--ink); text-align: center;
}

#map-close {
  /* gilt button: same recipe as .card button */
  /* ... (see ui-style.md gilded button recipe) */
  margin-top: calc(4 * var(--s));
}
#map-close:focus-visible {
  outline: calc(2 * var(--s)) solid var(--ghost);
  outline-offset: var(--s);
}

/* freed room label: candle-light; locked: muted */
.map-room.freed .map-room-name  { color: var(--candle-light); }
.map-room.locked .map-room-name { color: var(--muted); }

/* Map button in HUD: iron frame, 56px minimum touch target */
#map-btn {
  min-height: 56px; min-width: 56px;
  margin-left: calc(4 * var(--s));
  /* iron frame same as #mute */
}
#map-btn:focus-visible {
  outline: calc(2 * var(--s)) solid var(--ghost);
  outline-offset: var(--s);
}
```

---

### `src/main.ts` changes

Three additions, all minimal. All game key handlers (E, Space, Enter, number keys) are suppressed
while the map is open by checking `!mapOverlay.open` before processing them.

**1. Import and instantiate `MapOverlay`:**
```typescript
import { MapOverlay } from "./ui/map";
// ...
const mapOverlay = new MapOverlay();
```

**2. Wire the M key (add to the existing `keydown` block or inline):**
```typescript
// In the frame loop or a one-time keydown listener:
addEventListener("keydown", (e) => {
  if (e.code === "KeyM") {
    if (mapOverlay.open) {
      mapOverlay.hide(input, ui);
    } else if (phase === "explore" && !ui.busy) {
      mapOverlay.show(mapState(ROOMS, roomIndex, lit, freed), input);
    }
  }
});
```

**3. Wire the Map button:**
```typescript
document.getElementById("map-btn")!.addEventListener("click", () => {
  if (phase === "explore" && !ui.busy) {
    mapOverlay.show(mapState(ROOMS, roomIndex, lit, freed), input);
  }
});
```

**4. Suppress game keys while map is open:**
In the existing keydown listeners for E, Space, Enter and number keys, add an early check:
```typescript
if (mapOverlay.open) return;
```

**Closing from inside `MapOverlay`** uses a callback pattern: `show()` accepts an optional
`onClose?: () => void` parameter that `MapOverlay` calls from `_close()`. The main.ts
callback calls `mapOverlay.hide(input, ui)`.

---

### `tests/unit/mansion-map.test.ts` (new)

Uses `vitest` and `fast-check`. Imports `mapState` from `src/ui/map.ts` and `ROOMS` from
`src/game/rooms.ts`.

Arbitraries:
```typescript
const indexArb    = fc.integer({ min: 0, max: ROOMS.length - 1 });
const candlesArb  = fc.integer({ min: 0, max: 3 });
const freedArb    = fc.boolean();
```

---

### `tests/e2e/playthrough.mjs` additions

New async function `mansionMap()` added alongside the existing test functions and called
before `server.close()`. It runs five checks (Requirements 8.1–8.5).

---

## Component Interactions

```
main.ts (phase, lit, freed, roomIndex, mapOverlay.open)
  │
  ├── mapState(ROOMS, roomIndex, lit, freed)  ──▶  MapState (pure, no side effects)
  │
  └── mapOverlay.show(mapState, input)
        │  sets input.locked = true
        │  calls render(state) → DOM update
        └  focuses #map-close

  mapOverlay.hide(input, ui)
        │  sets input.locked = false
        └  calls ui.focusGame() → focuses #view
```

The map overlay does **not** subscribe to game state changes. It captures a snapshot of
`MapState` at the moment `show()` is called. If the player opens the map, the state shown
is frozen until they close and reopen it. This is intentional: the map is a brief reference
check, not a live dashboard.

---

## Error Handling

- **`mapState()` input bounds:** `currentIndex` is clamped to `[0, rooms.length - 1]` with
  `Math.max(0, Math.min(rooms.length - 1, currentIndex))`. Out-of-range values from a
  corrupted save cannot crash the function.
- **`candlesLit` bounds:** clamped to `[0, 3]`.
- **Missing DOM elements:** `MapOverlay` constructor reads `#map` and `#map-close`. Both
  are static in `index.html`; if either is absent in a future refactor, the constructor
  throws immediately at game load (fail fast, not silently).
- **`spriteToSvgMarkup` errors:** wrapped in try/catch; on failure the room slot shows an
  empty `<div>` rather than crashing the overlay.

---

## Testing Strategy

**Unit / property tests** (`tests/unit/mansion-map.test.ts`) cover `mapState()` with
fast-check. All eight correctness properties below map directly to test cases. Each property
runs 200 iterations with `fc.integer` and `fc.boolean` arbitraries; the function is pure
and in-memory so this is cheap.

**E2E tests** (`tests/e2e/playthrough.mjs`) cover browser behavior: M opens the overlay,
Escape closes it, the Map button works on a touch viewport, and the overlay is blocked
during the encounter. These are integration checks (one or two examples each) because
they test DOM state and input routing, not universal logic.

No property tests for the overlay's DOM rendering or the floor plan art: rendering is not
a pure function over inputs, and art row-length equality is validated at build time by the
pixel engine's compiler.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions
of a system — essentially, a formal statement about what the system should do. Properties
serve as the bridge between human-readable specifications and machine-verifiable correctness
guarantees.*

### Property 1: Exactly one room is marked as the player's location

*For any* valid combination of `currentIndex` (0–4), `candlesLit` (0–3), and `freed`
(boolean), `mapState()` returns a `MapState` where exactly one `RoomMapState` has
`isHere === true`.

**Validates: Requirements 3.4, 3.5, 7.1**

### Property 2: All rooms before the current room are freed

*For any* valid `currentIndex`, `candlesLit`, and `freed`, every `RoomMapState` at index
`i < currentIndex` in the returned `MapState` has `state === "freed"`.

**Validates: Requirements 3.3, 7.2**

### Property 3: All rooms after the current room are locked

*For any* valid `currentIndex`, `candlesLit`, and `freed`, every `RoomMapState` at index
`i > currentIndex` in the returned `MapState` has `state === "locked"`.

**Validates: Requirements 3.6, 7.3**

### Property 4: The current room's state depends only on the freed flag

*For any* valid `currentIndex` and `candlesLit`, the `RoomMapState` at `currentIndex`
has `state === "freed"` when `freed` is `true`, and `state === "current"` when `freed`
is `false`.

**Validates: Requirements 3.4, 3.5**

### Property 5: The nextStep string always names the right room (and never contains "the The")

*For any* valid inputs, the `nextStep` string in the returned `MapState` names the current
room when the state is `"current"`, names the next room when the current room is `"freed"`
and a next room exists, and equals `"Every ghost is at peace."` when all rooms are `"freed"`.
The string never contains "the The".

**Validates: Requirements 3.7, 7.4**

### Property 6: Locked rooms always have zero candles lit and freed rooms always have three

*For any* valid inputs, every `RoomMapState` with `state === "locked"` has `candlesLit === 0`,
and every `RoomMapState` with `state === "freed"` has `candlesLit === 3`.

**Validates: Requirements 3.2, 3.3, 3.6**

### Property 7: mapState() never opens the guard against invalid input

*For any* `currentIndex` outside `[0, rooms.length - 1]` or `candlesLit` outside `[0, 3]`,
`mapState()` clamps the value and still returns a structurally valid `MapState` without
throwing.

**Validates: Requirements 3.1**

### Property 8: Map overlay is blocked during non-explore phases and when ui.busy is true

*For any* game phase value that is not `"explore"`, or when `ui.busy` is `true`, pressing
M or clicking the Map button must leave the map overlay hidden.

**Validates: Requirements 1.6**

