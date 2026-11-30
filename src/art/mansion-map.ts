/**
 * Art for the mansion map: the folded-map icon on the HUD's Map button, and the pointed roof that caps the
 * Clock Tower on the floor plan. The rooms themselves are drawn by src/ui/map.ts from each room's state, with
 * the ghosts' own freed sprites, so the plan always matches the save.
 *
 * Kiro's first floor-plan sprite (one static strip of five boxes, with rows of two different lengths) was
 * replaced in review; see .kiro/specs/mansion-map/tasks.md.
 */
import { s } from "../lib/pixel/helpers";
import type { PixelSprite } from "../lib/pixel/types";

// A map folded in three: bone panels with a shaded middle, a candle-gold path and a blood-red X.
const MAP_ICON_ROWS = [
  "DDDDDDDDDDDDDDDD",
  "DwwwwDxxxxDwwwwD",
  "DwgwwDxxxxDwwwwD",
  "DwwgwDxxxxDwRwRD",
  "DwwwgDxxxxDwwRwD",
  "DwwwwDgxxxDwRwRD",
  "DwwwwDxgxxDwwgwD",
  "DwwwwDxxgxDwgwwD",
  "DwwwwDxxxgDgwwwD",
  "DwwwwDxxxxDwwwwD",
  "DDDDDDDDDDDDDDDD",
];

// The Clock Tower's slate spire, with a candle-gold finial. Drawn on top of the tower's room on the plan.
const TOWER_ROOF_ROWS = [
  "...........GG...........",
  "...........DD...........",
  "..........DkkD..........",
  ".........DkkkkD.........",
  "........DkkkkkkD........",
  ".......DkkkkkkkkD.......",
  "......DkkkkkkkkkkD......",
  ".....DkkkkkkkkkkkkD.....",
  "....DkkkkkkkkkkkkkkD....",
  "...DkkkkkkkkkkkkkkkkD...",
  "..DkkkkkkkkkkkkkkkkkkD..",
  ".DDDDDDDDDDDDDDDDDDDDDD.",
];

export const mapIcon: PixelSprite = s(
  "map-icon",
  "Mansion map icon",
  ["map", "ui", "icon"],
  "A map folded in three with a dotted path to an X. On the HUD button that opens the mansion map.",
  MAP_ICON_ROWS,
);

export const towerRoof: PixelSprite = s(
  "map-tower-roof",
  "Clock Tower spire",
  ["map", "room"],
  "The pointed slate roof that caps the Clock Tower on the mansion map.",
  TOWER_ROOF_ROWS,
);

export const MANSION_MAP_SPRITES: PixelSprite[] = [mapIcon, towerRoof];
