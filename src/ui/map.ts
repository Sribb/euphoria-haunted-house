/**
 * The mansion map. `mapState()` turns the save (current room, candles lit, ghost freed) into each room's
 * state and the next step in plain words; it is pure, and tests/unit/mansion-map.test.ts checks it with
 * fast-check. `MapOverlay` draws that state as a cutaway of the house, and `wireMap()` connects it to
 * the M key and the HUD's Map button.
 *
 * Kiro wrote the spec (.kiro/specs/mansion-map/), `mapState()` and its property tests. Its overlay only drew
 * a static picture, so Claude Code finished the drawing, the input handling and the browser checks in review.
 */
import { candleLit, candleUnlit } from "../art/candle";
import { mapIcon, towerRoof } from "../art/mansion-map";
import { PLAYER_SPRITES } from "../art/player";
import type { Input } from "../game/input";
import type { RoomScript } from "../game/room";
import { spriteToSvgMarkup } from "../lib/pixel/svg";
import type { UI } from "./ui";

/** Every sprite on the map is drawn at 2 screen pixels per art pixel, like the HUD's candles. */
const ART = 2;

/**
 * One room's entry in the map display.
 */
export type RoomMapState = {
  name: string;
  state: "freed" | "current" | "locked";
  candlesLit: number; // 0–3; always 3 for freed, 0 for locked, actual for current
  isHere: boolean;
};

/**
 * The complete state for rendering the map overlay.
 */
export type MapState = {
  rooms: RoomMapState[];
  nextStep: string;
};

/**
 * Compute the map state from game variables. Pure function: no side effects, all inputs clamped.
 * @param rooms - The ordered room scripts (typically ROOMS from src/game/rooms.ts)
 * @param currentIndex - The player's current room index (clamped to [0, rooms.length - 1])
 * @param candlesLit - Number of candles lit in current room (clamped to [0, 3])
 * @param freed - Whether the current room's ghost is freed
 * @returns A complete MapState for rendering
 */
export function mapState(
  rooms: RoomScript[],
  currentIndex: number,
  candlesLit: number,
  freed: boolean,
): MapState {
  // Clamp inputs
  const idx = Math.max(0, Math.min(rooms.length - 1, currentIndex));
  const lit = Math.max(0, Math.min(3, candlesLit));

  // Build room states
  const roomStates: RoomMapState[] = rooms.map((room, i) => {
    let state: "freed" | "current" | "locked";
    let candles: number;
    let isHere: boolean;

    if (i < idx) {
      // All rooms before current are freed
      state = "freed";
      candles = 3;
      isHere = false;
    } else if (i === idx) {
      // Current room
      if (freed) {
        state = "freed";
        candles = 3;
        isHere = true;
      } else {
        state = "current";
        candles = lit;
        isHere = true;
      }
    } else {
      // All rooms after current are locked
      state = "locked";
      candles = 0;
      isHere = false;
    }

    return {
      name: room.name,
      state,
      candlesLit: candles,
      isHere,
    };
  });

  // Compute nextStep
  let nextStep: string;
  const currentRoom = roomStates[idx];

  if (currentRoom.state === "current" && lit < 3) {
    // Still need to light candles: lowercase "The " to match natural English
    const roomName = currentRoom.name.startsWith("The ")
      ? currentRoom.name.slice(4) // Remove "The "
      : currentRoom.name;
    nextStep = `Next: light the three candles in the ${roomName}.`;
  } else if (currentRoom.state === "current" && lit === 3) {
    // Ready to face ghost
    const roomName = currentRoom.name.startsWith("The ")
      ? currentRoom.name.slice(4)
      : currentRoom.name;
    nextStep = `Next: face the ghost in the ${roomName}.`;
  } else if (currentRoom.state === "freed" && idx < rooms.length - 1) {
    // Can walk through door to next room
    const nextRoomName = roomStates[idx + 1].name;
    const nextName = nextRoomName.startsWith("The ")
      ? nextRoomName.slice(4)
      : nextRoomName;
    nextStep = `Next: walk through the open door to the ${nextName}.`;
  } else {
    // All rooms freed
    nextStep = "Every ghost is at peace.";
  }

  return { rooms: roomStates, nextStep };
}

// ---- the overlay (finished in review by Claude Code after Kiro's free credits ran out)

/** Where each room sits in the cutaway: the spire on top, the gallery upstairs, the cellar below ground. */
const FLOOR: Record<string, "tower" | "upper" | "ground" | "under"> = {
  clocktower: "tower",
  gallery: "upper",
  foyer: "ground",
  kitchen: "ground",
  cellar: "under",
};

/** The ghost's name in a room still to be freed is part of the surprise, so a locked room shows none of it. */
const LOCKED_NAME = "???";

const roomTile = (r: RoomMapState, script: RoomScript, num: number) => {
  const art = r.state === "locked"
    ? '<i class="map-lock"></i>'
    : `${r.state === "freed" ? spriteToSvgMarkup(script.ghost.freed, ART) : ""}${r.isHere ? spriteToSvgMarkup(PLAYER_SPRITES.down, ART) : ""}`;
  const candles = r.state === "locked"
    ? '<span class="map-foot-text">Locked</span>'
    : Array.from({ length: 3 }, (_, i) => spriteToSvgMarkup(i < r.candlesLit ? candleLit : candleUnlit, ART)).join("");
  return `<div class="map-room is-${r.state}${r.isHere ? " is-here" : ""}" data-key="${script.key}" data-num="${num}">
    <div class="map-room-head"><b>${num}</b><span class="map-room-name">${r.state === "locked" ? LOCKED_NAME : r.name}</span></div>
    <div class="map-room-body"><div class="map-room-art">${art}</div><div class="map-room-candles">${candles}</div></div>
    ${r.isHere ? '<span class="map-here">You are here</span>' : ""}
  </div>`;
};

/** What a screen reader hears for one room. A locked room's name stays hidden here too. */
const roomWords = (r: RoomMapState, num: number) => {
  const name = r.state === "locked" ? `Room ${num}, still locked` : `Room ${num}, ${r.name}`;
  const what = r.state === "freed" ? "its ghost is free" : r.state === "current" ? `${r.candlesLit} of 3 candles lit` : "";
  return [name, what, r.isHere ? "you are here" : ""].filter(Boolean).join(", ") + ".";
};

/**
 * The mansion map: a cutaway of the house with every room's state, and the next step in plain words.
 * While it is open the room is paused: the player cannot move, E, Space and Enter do nothing in the room,
 * and nothing else can open. M, Escape, the Close button or a click outside the frame closes it.
 */
export class MapOverlay {
  private el = document.getElementById("map")!;
  private plan = document.getElementById("map-plan")!;
  private next = document.getElementById("map-next-step")!;
  private list = document.getElementById("map-sr-list")!;
  private closeBtn = document.getElementById("map-close") as HTMLButtonElement;
  private isOpen = false;

  constructor(private rooms: RoomScript[], private ui: UI, private input: Input) {
    this.closeBtn.addEventListener("click", () => this.hide());
    // a click on the dark backdrop, outside the frame, closes it too
    this.el.addEventListener("click", (e) => { if (e.target === this.el) this.hide(); });
    // a drag on the map must not start the room's joystick underneath
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  get open() {
    return this.isOpen;
  }

  show(state: MapState) {
    this.render(state);
    this.isOpen = true;
    this.ui.busy = true;
    this.input.locked = true;
    this.ui.prompt(null);
    this.el.hidden = false;
    this.closeBtn.focus({ preventScroll: true });
  }

  hide() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.hidden = true;
    this.ui.busy = false;
    this.input.locked = false;
    // a key that closed the map (Enter or Space on Close) must not also act in the room
    this.input.takeAction();
    this.ui.focusGame();
  }

  private render(state: MapState) {
    const tiles = state.rooms.map((r, i) => ({ r, script: this.rooms[i], num: i + 1 }));
    const on = (floor: string) => tiles.filter((t) => (FLOOR[t.script.key] ?? "ground") === floor)
      .map((t) => roomTile(t.r, t.script, t.num)).join("");
    const tower = on("tower");
    this.plan.innerHTML = `<div class="map-house">
      ${tower ? `<div class="map-tower"><div class="map-spire">${spriteToSvgMarkup(towerRoof, ART)}</div><div class="map-wall">${tower}</div></div>` : ""}
      <div class="map-wall map-main">${on("upper")}<div class="map-pair">${on("ground")}</div></div>
      <div class="map-earth"><div class="map-wall">${on("under")}</div></div>
    </div>`;
    this.next.textContent = state.nextStep;
    this.list.innerHTML = tiles.map((t) => `<li>${roomWords(t.r, t.num)}</li>`).join("");
  }
}

/**
 * Wires the map into the game: the M key, the HUD's Map button, Escape, and Tab kept inside the map.
 * `canOpen` says whether the room is free to pause (exploring, nothing else open); `progress` reads the save.
 */
export const wireMap = (
  rooms: RoomScript[],
  ui: UI,
  input: Input,
  canOpen: () => boolean,
  progress: () => { index: number; lit: number; freed: boolean },
  onToggle?: (open: boolean) => void,
) => {
  const map = new MapOverlay(rooms, ui, input);
  const btn = document.getElementById("map-btn")!;
  btn.insertAdjacentHTML("afterbegin", `<span class="map-btn-icon" aria-hidden="true">${spriteToSvgMarkup(mapIcon, ART)}</span>`);
  const toggle = () => {
    if (map.open) { map.hide(); onToggle?.(false); return; }
    if (!canOpen()) return;
    const p = progress();
    map.show(mapState(rooms, p.index, p.lit, p.freed));
    onToggle?.(true);
  };
  btn.addEventListener("click", toggle);
  document.getElementById("map-close")!.addEventListener("click", () => onToggle?.(false));
  addEventListener("keydown", (e) => {
    if (e.code === "KeyM" && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) { toggle(); e.preventDefault(); return; }
    if (!map.open) return;
    if (e.code === "Escape") { map.hide(); onToggle?.(false); e.preventDefault(); }
    // Close is the map's only control, so Tab stays on it
    else if (e.code === "Tab") { document.getElementById("map-close")!.focus({ preventScroll: true }); e.preventDefault(); }
  });
  return map;
};
