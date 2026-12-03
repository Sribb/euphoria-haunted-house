/**
 * The tutorial in the first room: one line at a time, each one about the next thing to do, moving on as the
 * player does it. It runs in the Foyer only, once, and can be skipped (src/ui/coach.ts shows it).
 */

export const TUTORIAL_STEPS = ["move", "clue", "candles", "ghost", "door"] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

/** What the player has done so far in the first room. */
export type TutorialState = { moved: boolean; lit: number; freed: boolean };

/** The step to show: the first thing the player has not done yet. Never goes back once a later thing is done. */
export const tutorialStep = ({ moved, lit, freed }: TutorialState): TutorialStep =>
  freed ? "door" : lit >= 3 ? "ghost" : lit > 0 ? "candles" : moved ? "clue" : "move";

/** The line for a step, worded for a keyboard or a touch screen. `ghost` is the room ghost's name, like "the Miser". */
export const tutorialLine = (step: TutorialStep, touch: boolean, ghost: string): string => {
  const act = touch ? "tap the button that appears" : "press E";
  switch (step) {
    case "move": return touch ? "Drag on the left side of the screen to walk." : "Walk with WASD or the arrow keys.";
    case "clue": return `Glowing wisps mark clues. Walk up to one and ${act}.`;
    case "candles": return "Each clue lights one candle. Find the other clues to light all three.";
    case "ghost": return `All three candles are lit. Walk up to ${ghost} and ${act} to start the battle.`;
    case "door": return `${ghost[0].toUpperCase()}${ghost.slice(1)} is free. Walk through the open door. ${touch ? "Tap Map" : "Press M"} to see the whole house.`;
  }
};
