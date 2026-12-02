import { s, shade } from "../lib/pixel/helpers";

/**
 * Art for the clue games (src/ui/minigame.ts). The sort game's two cauldrons share one iron pot: the True
 * pot bubbles ectoplasm green and the False pot bubbles blood red, the palette's right and wrong colours.
 * 24x17, outlined in deep fog so the pot reads on the dark canvas.
 */
const CAULDRON_TRUE = [
  "........m.......N.......",
  "....N......m.......m....",
  "......NNmNNNNNNmNN......",
  "...NNNNNNNNNNNNNNNNNN...",
  ".DDDDDDDDDDDDDDDDDDDDDD.",
  "DxxxxxxxxxxxxxxxxxxxxxxD",
  ".DDXXXXXXXXXXXXXXXXXXDD.",
  "..DXxXXXXXXXXXXXXXXXXD..",
  ".DXxXXXXXXXXXXXXXXXXXXD.",
  ".DXxXXXXXXXXXXXXXXXXXXD.",
  ".DXXXXXXXXXXXXXXXXXXXXD.",
  ".DXXXXXXXXXXXXXXXXXXXkD.",
  "..DXXXXXXXXXXXXXXXXXkD..",
  "..DDXXXXXXXXXXXXXXXkDD..",
  "...DDDXXXXXXXXXXXDDDD...",
  "....DD.DDDDDDDDD.DD.....",
  "....DD...........DD.....",
];
/** The brew rises: the bubbles swap places, for a two-frame simmer. */
const SIMMER = [CAULDRON_TRUE, [
  "....m.......N.......m...",
  "........N.......m.......",
  "......NNNNNmNNNNNN......",
  "...NNNmNNNNNNNNNmNNNN...",
  ...CAULDRON_TRUE.slice(4),
]];
const BLOOD = { N: "R", m: "s", n: "r" };

export const cauldronTrue = s("cauldron-true", "Cauldron: True", ["game", "sort"], "The True pot, bubbling ectoplasm.", CAULDRON_TRUE, {
  frameMs: 260,
  frames: SIMMER,
});
export const cauldronFalse = s("cauldron-false", "Cauldron: False", ["game", "sort"], "The False pot, bubbling blood red.", shade(CAULDRON_TRUE, BLOOD), {
  frameMs: 260,
  frames: SIMMER.map((f) => shade(f, BLOOD)),
});

export const GAME_SPRITES = [cauldronTrue, cauldronFalse];
