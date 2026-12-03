import story2 from "../../content/euphoria/if2-story.json";
import { candleLit } from "../art/candle";
import { miserRestless } from "../art/miser";
import { wisp } from "../art/props";
import type { Sound } from "../game/audio";
import type { Input } from "../game/input";
import { spriteToSvgMarkup } from "../lib/pixel/svg";
import type { UI } from "./ui";

const INTRO_KEY = "euphoria-haunted-intro-seen";

/**
 * The way in: the title card, the how-to-play card (shown once), the sound button and the touch action
 * button. `walkIn` plays the walk through the front door after "Enter the house" and resolves once the Foyer
 * is on screen; `onBegin` runs when play starts. Call `ready()` once the house has loaded.
 */
export const wireTitle = (ui: UI, sound: Sound, input: Input, onBegin: () => void, walkIn: () => Promise<void>) => {
  const intro = document.getElementById("intro")!;
  // Atlas is Euphoria's mascot; his sprite ships with the lesson 2 story art. Every size is a whole multiple.
  const ICONS = { wisp: [wisp, 8], candle: [candleLit, 3], ghost: [miserRestless, 2], atlas: [story2.art.actors.atlas, 4] } as const;
  for (const el of document.querySelectorAll<HTMLElement>("[data-icon]")) {
    const [sprite, size] = ICONS[el.dataset.icon as keyof typeof ICONS];
    el.innerHTML = spriteToSvgMarkup(sprite, size);
  }
  const begin = () => {
    intro.hidden = true;
    try { localStorage.setItem(INTRO_KEY, "1"); } catch { /* the intro just shows again next time */ }
    document.getElementById("hud")!.hidden = false;
    onBegin();
    input.takeAction();
    ui.stickHint();
    ui.focusGame();
  };
  const start = async () => {
    sound.start();
    document.getElementById("title")!.hidden = true;
    await walkIn();
    let seen = false;
    try { seen = localStorage.getItem(INTRO_KEY) === "1"; } catch { /* storage blocked: show the intro */ }
    if (seen) return begin();
    intro.hidden = false;
    (document.getElementById("begin") as HTMLButtonElement).focus({ preventScroll: true });
    intro.scrollTop = 0;
  };
  const startBtn = document.getElementById("start") as HTMLButtonElement;
  startBtn.addEventListener("click", () => void start());
  document.getElementById("begin")!.addEventListener("click", begin);
  const muteBtn = document.getElementById("mute")!;
  muteBtn.addEventListener("click", () => {
    sound.setMuted(!sound.muted);
    muteBtn.setAttribute("aria-pressed", String(sound.muted));
    muteBtn.textContent = sound.muted ? "Sound off" : "Sound on";
    // back to the room, so the next Space or Enter acts in the game and does not flip the sound again
    ui.focusGame();
  });
  document.getElementById("act")!.addEventListener("click", () => input.pressAction());
  return {
    /** The game is ready: the title's button said "Loading..." until now. */
    ready: () => {
      startBtn.textContent = "Enter the house";
      startBtn.disabled = false;
      startBtn.focus();
    },
  };
};
