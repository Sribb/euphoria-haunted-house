# Requirements Document

## Introduction

The mansion map is a fullscreen overlay that shows the player where they are in the five-room haunted
house and what to do next. Each room has one of three states: freed (warm and lit), current (marked
with the player), or locked (dark, name hidden). One plain-English sentence below the floor plan
says the immediate next step. The overlay opens with M or the Map button in the HUD and closes with
M, Escape, or a Close button. It is blocked while any other screen (dialog, encounter, movie, title,
intro, end card) is active.

## Glossary

- **Map Overlay**: the fullscreen panel rendered by `src/ui/map.ts` that shows the mansion floor plan.
- **MapState**: the pure data record computed by `mapState()` describing every room's state and the
  next-step line; used by the Map Overlay and by property tests.
- **Room State**: one of `"freed"`, `"current"`, or `"locked"` for each room in `ROOMS`.
- **Floor Plan**: the pixel-art pixel-art schematic of all five rooms drawn in `src/art/mansion-map.ts`.
- **Next-Step Line**: a single plain-English sentence beneath the floor plan describing the
  immediate action the player should take.
- **UI**: the DOM layer in `src/ui/ui.ts` that exposes a `busy` flag and owns the `#hud` element in
  `index.html`.
- **Input**: the keyboard and touch handler in `src/game/input.ts`; its `locked` flag pauses
  movement.
- **HUD**: the `#hud` element in `index.html`, which contains the status bar and the Sound button.
- **Game**: the frame loop and state machine in `src/main.ts`.

## Requirements

### Requirement 1: Open and close the Map Overlay

**User Story:** As a player, I want to open and close the mansion map at any time while exploring a
room, so that I can check my progress without breaking my game state.

#### Acceptance Criteria

1. WHEN the player presses M during the `"explore"` phase and `ui.busy` is `false`, THE Map Overlay
   SHALL open.
2. WHEN the player clicks or taps the Map button in `#hud` during the `"explore"` phase and
   `ui.busy` is `false`, THE Map Overlay SHALL open.
3. WHILE the Map Overlay is open, WHEN the player presses M or Escape, THE Map Overlay SHALL close.
4. WHILE the Map Overlay is open, WHEN the player activates the Close button inside the overlay, THE
   Map Overlay SHALL close.
5. WHILE the Map Overlay is open, THE Game SHALL pause player movement (equivalent to setting
   `input.locked` to `true` for the duration).
6. IF the game phase is not `"explore"` OR `ui.busy` is `true`, THEN THE Map Overlay SHALL not open
   in response to M or the Map button.
7. WHEN the Map Overlay closes, THE Game SHALL return keyboard focus to the game canvas (`#view`).
8. WHILE the Map Overlay is open, NO game keys SHALL act EXCEPT M (to close) and Escape (to close).
   Game keys include E (action), Space (action), Enter (action), and the number keys.

### Requirement 2: Map button in the HUD

**User Story:** As a player on any device, I want a Map button in the HUD so that I can open the
map without memorising a keyboard shortcut.

#### Acceptance Criteria

1. THE HUD SHALL contain a Map button (`#map-btn`) placed next to the Sound button (`#mute`) in
   `#hud`.
2. THE Map button SHALL have a minimum touch-target height of 56px and a minimum width of 56px.
3. THE Map button SHALL be separated from the Sound button by at least 8px.
4. THE Map button SHALL not cover the joystick area (left 60% of the screen) or the action button
   (`#act`).
5. THE Map button SHALL use the iron frame and token colours defined in `ui-style.md`, matching the
   Sound button's visual treatment.

### Requirement 3: Room state computation

**User Story:** As a developer, I want a pure function that computes the map state from game
variables, so that the display logic and the property tests share one source of truth.

#### Acceptance Criteria

1. THE `mapState()` function SHALL accept `rooms` (the ordered `RoomScript[]`), `currentIndex`
   (number), `candlesLit` (number 0–3), and `freed` (boolean) and return a `MapState` record.
2. THE `MapState` record SHALL contain one `RoomEntry` per room, each with `name`, `roomState`
   (`"freed"` | `"current"` | `"locked"`), `ghostFreedSprite` (the room's freed `PixelSprite`),
   `candlesLit` (0–3 for the current room, `3` for freed rooms, `0` for locked rooms), and
   `isHere` (boolean).
3. THE `mapState()` function SHALL mark every room whose index is less than `currentIndex` as
   `"freed"`.
4. THE `mapState()` function SHALL mark the room at `currentIndex` as `"freed"` and set `isHere`
   to `true` WHEN `freed` is `true`.
5. THE `mapState()` function SHALL mark the room at `currentIndex` as `"current"` and set `isHere`
   to `true` WHEN `freed` is `false`.
6. THE `mapState()` function SHALL mark every room whose index is greater than `currentIndex` as
   `"locked"`.
7. THE `MapState` record SHALL contain a `nextStep` string following these rules: WHEN the current
   room is `"current"` and `candlesLit` is less than 3, the string is `"Next: light the three
   candles in the Foyer."` (the room name with leading "The " lowercased). WHEN the current room is
   `"current"` and `candlesLit` equals 3, the string is `"Next: face the ghost in the Cellar."`
   (the room name with leading "The " lowercased). WHEN the current room is `"freed"` and there is
   a next room, the string is `"Next: walk through the open door to the Clock Tower."` (the next
   room name with leading "The " lowercased). WHEN every room is `"freed"`, the string is `"Every
   ghost is at peace."`.

### Requirement 4: Map Overlay display

**User Story:** As a player, I want the map to show each room's state clearly so that I can
understand my progress at a glance.

#### Acceptance Criteria

1. WHILE the Map Overlay is open, THE Map Overlay SHALL display the Floor Plan sprite from
   `src/art/mansion-map.ts` scaled to a whole-number multiple of `--s` that fits within the
   viewport.
2. WHILE the Map Overlay is open, THE Map Overlay SHALL render each room's label using the room's
   `name` from `RoomScript` WHEN the room state is `"freed"` or `"current"`, and SHALL render
   `"???"` WHEN the room state is `"locked"`.
3. WHILE the Map Overlay is open, THE Map Overlay SHALL render the freed ghost sprite for each
   room whose state is `"freed"`, using the `freed` `PixelSprite` from that room's `ghost`
   property in `RoomScript`.
4. WHILE the Map Overlay is open, THE Map Overlay SHALL render the player sprite alongside the
   current room marker and the text `"You are here"`.
5. WHILE the Map Overlay is open, THE Map Overlay SHALL show a candle count indicator (0–3) for
   the room whose state is `"current"`.
6. WHILE the Map Overlay is open, THE Map Overlay SHALL display the `nextStep` string from
   `MapState` beneath the floor plan.
7. THE Map Overlay SHALL use the gilt frame, iron frame, `--candle-light` for freed rooms and
   `"???"` label text, `--muted` for locked rooms, and token colours as specified in `ui-style.md`.
8. THE Map Overlay SHALL open with the stepped `clip-path` wipe animation (`steps(4)`, 160ms)
   used by other panels, and SHALL appear instantly under
   `@media (prefers-reduced-motion: reduce)`.

### Requirement 5: Accessibility and keyboard navigation

**User Story:** As a keyboard or screen-reader user, I want the map to be fully navigable and
announced, so that I can access the same information as a mouse or touch user.

#### Acceptance Criteria

1. THE Map Overlay SHALL have `role="dialog"` and an `aria-label` that names it (for example
   `"Mansion map"`).
2. WHEN the Map Overlay opens, THE Map Overlay SHALL move keyboard focus to the Close button inside
   the overlay.
3. WHILE the Map Overlay is open, THE Map Overlay SHALL trap Tab focus within the overlay (the
   Close button is the only focusable element, so Tab cycles back to it).
4. THE Map Overlay SHALL contain a visually hidden text list of all rooms with their state, candle
   count for the current room, and the `nextStep` string, readable by screen readers.
5. THE Close button SHALL have a visible focus ring using `--ghost` (`#6FE3E8`) with
   `outline-offset: var(--s)`, matching the focus style in `ui-style.md`.

### Requirement 6: Floor plan art

**User Story:** As a player, I want the floor plan to look like the haunted house in the game's
pixel-art style, so that the map feels like part of the game world.

#### Acceptance Criteria

1. THE Floor Plan sprite in `src/art/mansion-map.ts` SHALL represent all five rooms joined by
   doors in the order `Foyer`, `Cellar`, `Clock Tower`, `Portrait Gallery`, `Kitchen`.
2. THE Floor Plan sprite SHALL use only colours from `HAUNTED_PIXEL_PALETTE` as defined in
   `src/lib/pixel/haunted-palette.ts`.
3. THE Floor Plan sprite SHALL be exported and added to `HAUNTED_ART` in `src/art/index.ts`.
4. THE Floor Plan sprite rows SHALL all be the same length (no miscounted rows).

### Requirement 7: Property tests

**User Story:** As a developer, I want property-based tests for `mapState()` so that correctness
holds for any valid input, not just hand-picked examples.

#### Acceptance Criteria

1. THE test file `tests/unit/mansion-map.test.ts` SHALL use fast-check to verify that for any
   valid `currentIndex` (0–4), `candlesLit` (0–3), and `freed` (boolean), exactly one `RoomEntry`
   has `isHere` set to `true`.
2. THE test file SHALL verify that all rooms with index less than `currentIndex` have `roomState`
   equal to `"freed"`.
3. THE test file SHALL verify that all rooms with index greater than `currentIndex` have `roomState`
   equal to `"locked"`.
4. THE test file SHALL verify that the `nextStep` string names the correct room: the current room's
   `name` with leading "The " lowercased WHEN the state is `"current"`, the next room's `name` with
   leading "The " lowercased WHEN the state is `"freed"` with a next room available, or the fixed
   string `"Every ghost is at peace."` WHEN all rooms are freed. Add a property that checks
   `nextStep` never contains "the The".

### Requirement 8: End-to-end browser checks

**User Story:** As a developer, I want automated browser checks so that the map works correctly
in real Chrome on desktop and on a simulated phone.

#### Acceptance Criteria

1. THE playthrough test in `tests/e2e/playthrough.mjs` SHALL verify that pressing M opens the Map
   Overlay (the overlay element becomes visible) and pressing Escape closes it.
2. THE playthrough test SHALL verify that after the Foyer ghost is freed, before the player walks
   through the door: the Foyer is marked as freed-and-here, the Cellar is marked as the next
   current room, and the remaining three rooms are marked as locked. After walking into the Cellar:
   the Foyer is marked as freed, the Cellar is marked as current-and-here, and the remaining three
   are locked.
3. THE playthrough test SHALL verify that M does not open the Map Overlay while `#battle` is
   visible (encounter is active).
4. THE playthrough test SHALL verify that on a 390 px wide touch viewport, tapping the Map button
   opens the Map Overlay.
5. THE playthrough test SHALL verify that pressing E with the map open near a clue does not start
   that clue's movie (E is blocked while the map is open).

