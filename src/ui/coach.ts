import { TUTORIAL_STEPS, tutorialLine, tutorialStep, type TutorialStep } from "../game/tutorial";

const DONE_KEY = "euphoria-haunted-tutorial-done";

/**
 * The tutorial banner: Atlas and one line under the HUD, in the first room only, until the player walks out
 * of it or presses Skip. The steps themselves are in src/game/tutorial.ts.
 */
export class Coach {
  private el = document.getElementById("coach")!;
  private line = this.el.querySelector(".line") as HTMLElement;
  private count = this.el.querySelector(".count") as HTMLElement;
  private on = true;
  private moved = false;
  private shown: string | null = null;

  constructor(onSkip: () => void) {
    try { this.on = localStorage.getItem(DONE_KEY) !== "1"; } catch { /* storage blocked: show it this visit */ }
    // a press on the banner is not the start of a joystick drag (src/game/input.ts listens on the stage)
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.el.querySelector(".skip")!.addEventListener("click", () => { this.finish(); onSkip(); });
    addEventListener("resize", () => { if (!this.el.hidden) this.place(); });
  }

  /** Call every frame. `visible` is false while a movie, game, dialog or battle is up. */
  update(o: { room: number; visible: boolean; walked: number; lit: number; freed: boolean; touch: boolean; ghost: string }) {
    if (!this.on) return;
    if (o.room > 0) return this.finish();
    if (o.walked > 1) this.moved = true;
    const step: TutorialStep = tutorialStep({ moved: this.moved, lit: o.lit, freed: o.freed });
    const text = tutorialLine(step, o.touch, o.ghost);
    if (text !== this.shown) {
      this.shown = text;
      this.line.textContent = text;
      this.count.textContent = `Tutorial ${TUTORIAL_STEPS.indexOf(step) + 1} of ${TUTORIAL_STEPS.length}`;
    }
    if (this.el.hidden === o.visible) {
      this.el.hidden = !o.visible;
      if (o.visible) this.place();
    }
  }

  /** The banner's bottom edge, for anything that must sit below it (the toast), or 0 when it is hidden. */
  get bottom() { return this.el.hidden ? 0 : this.el.getBoundingClientRect().bottom; }

  private place() {
    const hud = document.querySelector("#hud .status")!.getBoundingClientRect();
    this.el.style.top = `${hud.height ? Math.round(hud.bottom) + 8 : 24}px`;
  }

  private finish() {
    this.on = false;
    this.el.hidden = true;
    try { localStorage.setItem(DONE_KEY, "1"); } catch { /* it just shows again next visit */ }
  }
}
