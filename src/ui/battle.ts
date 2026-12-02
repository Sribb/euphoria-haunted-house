import type { Question } from "../game/room";
import { spriteToSvgMarkup } from "../lib/pixel/svg";
import type { PixelSprite } from "../lib/pixel/types";
import { ADVANCE, ART, coarse, type UI } from "./ui";

/**
 * The boss battle's screen. Like a classic handheld monster battle: the ghost's name plate and health bar at
 * the top left, yours above the move box at the bottom right, and the move box itself. Each turn the ghost
 * attacks with a question ("The Miser used Locked Drawer!") and the answers are your moves. A right answer
 * is a hit on the ghost; a wrong one hits your lantern, and the ghost explains. The rules are game/battle.ts.
 */

/** How long the marked answers hold before the explanation starts. A press skips it. */
const BEAT_MS = 450;
/** Taps, and the keys that also close dialog, cannot choose an answer until this long after it appears. */
const ARM_MS = 350;
const REVIVE = "Your lantern went out, and Atlas relit it.";
/**
 * The lesson's explanation for an answer. Some explanations open with their own verdict word ("Correct!",
 * "Not quite."); the panel says the verdict itself, so that one word is dropped. Nothing else is changed.
 */
const explain = (q: Question, good: boolean) => (good ? q.right : q.wrong).replace(/^(Right\.|Correct!|Not quite\.)\s+/, "");

export type Foe = { name: string; face?: PixelSprite; max: number; replies: string[] };
export type Outcome = { firstTry: boolean; revived: boolean };

export class BattleScreen {
  private el = document.getElementById("battle") as HTMLElement;
  private panel = this.el.querySelector(".panel") as HTMLElement;
  private foe = { name: "", max: 1 };
  private heroMax = 1;
  private longestReply = "";

  constructor(private ui: UI) {
    this.panel.addEventListener("scroll", this.cue, { passive: true });
    addEventListener("resize", this.cue);
  }

  /** Shows the "More below" cue while part of the move box is scrolled out of view, and keeps your plate above it. */
  private cue = () => {
    const p = this.panel;
    p.classList.toggle("more-below", p.scrollHeight - p.scrollTop - p.clientHeight > 2);
    this.el.style.setProperty("--panel-h", `${p.offsetHeight}px`);
  };

  /** Opens the battle with both health bars full. */
  open(foe: Foe, heroMax: number) {
    this.ui.busy = true;
    this.ui.prompt(null);
    this.ui.stage.classList.add("battle");
    this.el.hidden = false;
    this.foe = { name: foe.name, max: foe.max };
    this.heroMax = heroMax;
    // "The " is its own span so the phone layout can drop it and fit the plate beside the sound button
    const plate = this.el.querySelector(".name") as HTMLElement;
    const [, the, rest] = /^(The )?(.*)$/.exec(foe.name)!;
    plate.innerHTML = `<span class="the"></span><span></span>`;
    (plate.firstElementChild as HTMLElement).textContent = the ?? "";
    (plate.lastElementChild as HTMLElement).textContent = rest;
    plate.setAttribute("aria-label", foe.name);
    this.setHp(foe.max, heroMax, true);
    this.setFace(foe.face);
    // room for the longest reply plus the revive line, so the box never grows mid-battle
    this.longestReply = `${foe.replies.reduce((a, b) => (b.length > a.length ? b : a), "")} ${REVIVE}`;
  }

  /** Both health bars. They drain in whole steps; `instant` skips the drain (opening the battle). */
  setHp(ghost: number, hero: number, instant = false) {
    const bar = (sel: string, left: number, max: number, what: string) => {
      const hp = this.el.querySelector(sel) as HTMLElement;
      const pct = Math.max(0, Math.min(100, (left / max) * 100));
      hp.classList.toggle("instant", instant);
      hp.classList.toggle("mid", pct <= 50 && pct > 25);
      hp.classList.toggle("low", pct <= 25);
      hp.style.setProperty("--hp", `${pct}%`);
      hp.setAttribute("aria-label", `${what}: ${left} of ${max}`);
    };
    bar(".foe .hp", ghost, this.foe.max, `${this.foe.name}'s health`);
    bar(".hero .hp", hero, this.heroMax, "Your lantern");
  }

  /** The ghost's current mood beside its reply. */
  private setFace(face?: PixelSprite) {
    (this.el.querySelector(".portrait") as HTMLElement).innerHTML = face ? spriteToSvgMarkup(face, ART) : "";
  }

  /**
   * Chooses the roomiest type size that keeps the box under its cap (`--cap` in encounter.css), then locks
   * the box's height to the tallest it will be for this question, asking or explaining, so it never jumps.
   */
  private fitPanel(q: Question, panel: HTMLElement, buttons: HTMLButtonElement[]) {
    const fb = panel.querySelector(".feedback") as HTMLElement;
    const opts = panel.querySelector(".options") as HTMLElement;
    const size = (b: HTMLButtonElement) => (b.textContent ?? "").length;
    const longestWrong = buttons.filter((_, i) => i !== q.correct).reduce((a, b) => (size(b) > size(a) ? b : a));
    const cap = parseFloat(getComputedStyle(panel).maxHeight) || innerHeight / 2;
    panel.style.minHeight = "";
    panel.style.maxHeight = "none";
    const heightOf = (state: "" | "good" | "bad") => {
      panel.classList.toggle("told", state !== "");
      opts.classList.toggle("solo", state === "good");
      buttons.forEach((btn, i) => {
        btn.disabled = state !== "";
        btn.classList.toggle("right", state !== "" && i === q.correct);
        btn.classList.toggle("wrong", state === "bad" && btn === longestWrong);
      });
      fb.textContent = state ? `${this.longestReply} ${explain(q, state === "good")}` : "";
      return panel.offsetHeight;
    };
    let need = 0;
    for (const fit of ["panel", "panel dense", "panel dense brief", "panel dense brief bare"]) {
      panel.className = fit;
      need = Math.max(heightOf("good"), heightOf("bad"), heightOf(""));
      if (need <= cap) break;
    }
    panel.style.maxHeight = "";
    // capped by --cap too, so turning a phone sideways mid-question cannot push the box off the screen
    panel.style.minHeight = `min(${Math.min(need, cap)}px, var(--cap))`;
  }

  /** The ghost attacks with a question; resolves with the chosen option index. */
  ask(q: Question, attack: string): Promise<number> {
    const b = this.el;
    const panel = this.panel;
    const opts = b.querySelector(".options") as HTMLElement;
    const n = q.options.length;
    const touch = coarse();
    const line = `${this.foe.name} used ${attack}!`;
    (b.querySelector(".attack") as HTMLElement).textContent = line;
    (b.querySelector(".question") as HTMLElement).textContent = q.prompt;
    (b.querySelector(".feedback") as HTMLElement).textContent = "";
    (b.querySelector(".more") as HTMLElement).hidden = true;
    (b.querySelector(".verdict") as HTMLElement).textContent = touch ? "Tap your move." : `Press ${n > 2 ? `1 to ${n}` : "1 or 2"}, or click your move.`;
    opts.innerHTML = "";
    opts.classList.toggle("pair", n <= 2);
    const buttons = q.options.map((text, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.setProperty("--i", String(i));
      btn.innerHTML = `<b><i>${i + 1}</i></b><span></span>`;
      (btn.querySelector("span") as HTMLElement).textContent = text;
      opts.append(btn);
      return btn;
    });
    this.fitPanel(q, panel, buttons);
    panel.scrollTop = 0;
    this.cue();
    this.ui.announce(`${line} ${q.prompt} ${q.options.map((o, i) => `${i + 1}: ${o}.`).join(" ")}`);
    // a finger has no resting place, so nothing starts selected on a touch screen
    let sel = touch ? -1 : 0;
    const mark = () => buttons.forEach((btn, i) => btn.classList.toggle("sel", i === sel));
    mark();
    if (!touch) buttons[0].focus({ preventScroll: true });
    const shownAt = performance.now();
    return new Promise((resolve) => {
      let picked = false;
      const pick = (i: number) => {
        if (picked || i < 0) return;
        picked = true;
        removeEventListener("keydown", onKey);
        // a disabled button that keeps focus can swallow the next key press, so let go of it first
        if (document.activeElement instanceof HTMLElement && opts.contains(document.activeElement)) document.activeElement.blur();
        buttons.forEach((btn) => (btn.disabled = true));
        resolve(i);
      };
      const cols = n <= 2 || innerWidth > 640 ? 2 : 1;
      const move = (to: number) => {
        sel = Math.max(0, Math.min(n - 1, to));
        mark();
        buttons[sel].focus({ preventScroll: true });
        // on a short screen the chosen answer may sit below the fold of the scrolling box
        buttons[sel].scrollIntoView({ block: "nearest" });
      };
      const onKey = (e: KeyboardEvent) => {
        const k = Number(e.key);
        if (k >= 1 && k <= n) return pick(k - 1);
        if (e.code === "ArrowRight" || e.code === "KeyD") move(sel + 1);
        else if (e.code === "ArrowLeft" || e.code === "KeyA") move(sel - 1);
        else if (e.code === "ArrowDown" || e.code === "KeyS") move(sel < 0 ? 0 : sel + cols);
        else if (e.code === "ArrowUp" || e.code === "KeyW") move(sel - cols);
        else if (ADVANCE.has(e.code)) {
          // these keys also close the ghost's last line, so a press already on its way must not choose
          if (!e.repeat && performance.now() - shownAt > ARM_MS) pick(sel);
        } else return;
        e.preventDefault();
      };
      setTimeout(() => addEventListener("keydown", onKey), 60);
      // taps arm a moment after the answers appear, so a tap already in flight can never choose one
      setTimeout(() => buttons.forEach((btn, i) => btn.addEventListener("click", () => pick(i))), ARM_MS);
      buttons.forEach((btn, i) => {
        btn.addEventListener("pointerenter", () => { sel = i; mark(); });
        btn.addEventListener("focus", () => { sel = i; mark(); });
        // the keyboard chooses through onKey alone; this stops Space from also clicking the focused button
        btn.addEventListener("keyup", (e) => { if (e.code === "Space") e.preventDefault(); });
      });
    });
  }

  /**
   * Marks the move (frame, icon and words), calls the hit, holds a beat, then swaps the spent moves for the
   * ghost's explanation and waits for Next. `face` is the ghost's mood after this answer.
   */
  async answer(q: Question, chosen: number, attack: string, ghostLine: string, face: PixelSprite | undefined, out: Outcome) {
    const b = this.el;
    const panel = this.panel;
    const opts = b.querySelector(".options") as HTMLElement;
    const buttons = [...opts.querySelectorAll<HTMLButtonElement>("button")];
    const good = chosen === q.correct;
    const verdict = good ? (out.firstTry ? "A direct hit!" : "A hit!") : `${attack} hits you!`;
    const text = `${ghostLine} ${explain(q, good)}${out.revived ? ` ${REVIVE}` : ""}`;
    const tag = (btn: HTMLButtonElement, cls: string, words: string) => {
      btn.classList.add(cls);
      btn.insertAdjacentHTML("beforeend", `<span class="sr-only"> ${words}</span>`);
    };
    buttons.forEach((btn) => btn.classList.remove("sel"));
    tag(buttons[chosen], good ? "right" : "wrong", good ? "Your answer. Right." : "Your answer. Not quite.");
    if (!good) tag(buttons[q.correct], "right", "The right answer.");
    if (face) this.setFace(face);
    this.ui.announce(`${good ? "Right." : "Not quite."} ${verdict} ${text}`);
    const fb = b.querySelector(".feedback") as HTMLElement;
    fb.className = `feedback ${good ? "good" : "bad"}`;
    const reveal = () => {
      panel.classList.add("told", good ? "good" : "bad");
      opts.classList.toggle("solo", good);
      (b.querySelector(".verdict") as HTMLElement).textContent = verdict;
    };
    await this.ui.type(fb, text, panel, BEAT_MS, reveal);
    this.cue();
    const more = b.querySelector(".more") as HTMLElement;
    more.hidden = false;
    await this.ui.waitAdvance(panel);
    more.hidden = true;
  }

  close() {
    this.ui.stage.classList.remove("battle");
    this.el.hidden = true;
    this.ui.busy = false;
    this.ui.focusGame();
  }
}
