import { candleLit, candleUnlit } from "../art/candle";
import { cauldronFalse, cauldronTrue } from "../art/games";
import { deal, OrderRound, SortRound, type MiniGame, type OrderGame, type SortGame } from "../game/minigames";
import { spriteToSvgMarkup } from "../lib/pixel/svg";
import type { PixelSprite } from "../lib/pixel/types";

/**
 * The clue-game overlay. Like a clue movie it opens with a title card and a Start button and ends with
 * Continue, but in between the player plays: the sort game drops the lesson's true-or-false statements one
 * at a time toward two cauldrons, and the order game asks for the lesson's items in order. Rules live in
 * game/minigames.ts; this file draws, times and listens.
 */
export type GameHooks = { start?: () => void; right?: (n: number) => void; wrong?: () => void; end?: () => void };
export type GameResult = { right: number; of: number };

const $ = <T extends HTMLElement = HTMLElement>(root: HTMLElement, sel: string) => root.querySelector(sel) as T;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** A key held from before a button appeared, or the press that opened it, must not press it. */
const ARM_MS = 250;
const isGo = (e: KeyboardEvent) => e.code === "Enter" || e.code === "Space" || e.code === "KeyE";
/** How long a statement takes to fall: time to read it twice at a calm pace, within limits. */
const fallMs = (text: string) => Math.min(9000, Math.max(5500, text.length * 80));
const pip = (on: boolean) => spriteToSvgMarkup({ ...(on ? candleLit : candleUnlit), frames: undefined }, 2);
/** A sprite's frames as SVG, swapped on a timer so the brew simmers. */
const animated = (sp: PixelSprite, scale: number) => (sp.frames ?? [sp.rows]).map((rows) => spriteToSvgMarkup({ ...sp, rows, frames: undefined }, scale));

/** Resolves on a click or tap of `button`, or on Enter, Space or E once it has been up for ARM_MS. */
const pressed = (button: HTMLButtonElement) =>
  new Promise<void>((resolve) => {
    let armed = false;
    const go = () => {
      button.onclick = null;
      removeEventListener("keydown", onKey);
      resolve();
    };
    const onKey = (e: KeyboardEvent) => { if (armed && isGo(e) && !e.repeat) { e.preventDefault(); go(); } };
    button.onclick = (e) => { if (armed || e.detail > 0) go(); };
    addEventListener("keydown", onKey);
    setTimeout(() => (armed = true), ARM_MS);
  });

export class GamePlayer {
  private root = document.getElementById("game") as HTMLElement;
  private board = $(this.root, ".board");
  private said = $(this.root, ".said");
  private pips = $(this.root, ".pips");
  private go = $<HTMLButtonElement>(this.root, ".go");
  private timers: number[] = [];

  constructor(private reducedMotion: boolean) {}

  async play(game: MiniGame, hooks: GameHooks = {}): Promise<GameResult> {
    const r = this.root;
    r.hidden = false;
    r.className = `is-${game.kind}`;
    $(r, ".kicker").textContent = game.kicker;
    $(r, "h2").textContent = game.title;
    $(r, ".how").textContent = game.how;
    this.board.innerHTML = "";
    this.said.textContent = "";
    this.setPips(game.items.length, 0);
    this.go.textContent = "Start";
    this.go.hidden = false;
    this.go.focus({ preventScroll: true });
    await pressed(this.go);
    this.go.hidden = true;
    r.focus({ preventScroll: true });
    hooks.start?.();
    const result = game.kind === "sort" ? await this.sort(game, hooks) : await this.order(game, hooks);
    hooks.end?.();
    this.go.textContent = "Continue";
    this.go.hidden = false;
    this.go.focus({ preventScroll: true });
    await pressed(this.go);
    this.timers.forEach(clearInterval);
    this.timers = [];
    r.hidden = true;
    return result;
  }

  private setPips(of: number, right: number, marked = 0) {
    this.pips.innerHTML = Array.from({ length: of }, (_, i) => `<span class="${i < marked ? (i < right ? "won" : "lost") : ""}">${pip(i < right)}</span>`).join("");
  }

  /** The sort game: each statement falls toward the cauldrons; throw it left (True) or right (False). */
  private async sort(game: SortGame, hooks: GameHooks): Promise<GameResult> {
    const round = new SortRound(game.items);
    this.board.className = "board";
    this.board.innerHTML = `
      <div class="sky"><div class="stmt"><span></span></div></div>
      <div class="pots">
        <button type="button" class="pot" data-bin="0"><span class="art"></span><b>${game.bins[0]}</b><i>&larr; or 1</i></button>
        <button type="button" class="pot" data-bin="1"><span class="art"></span><b>${game.bins[1]}</b><i>&rarr; or 2</i></button>
      </div>`;
    const pots = [...this.board.querySelectorAll<HTMLButtonElement>(".pot")];
    pots.forEach((pot, i) => {
      const frames = animated(i === 0 ? cauldronTrue : cauldronFalse, 4);
      const art = $(pot, ".art");
      let f = 0;
      art.innerHTML = frames[0];
      if (!this.reducedMotion) this.timers.push(window.setInterval(() => (art.innerHTML = frames[(f = (f + 1) % frames.length)]), 260));
    });
    const sky = $(this.board, ".sky");
    const card = $(this.board, ".stmt");
    let marked = 0;
    while (!round.done()) {
      const item = round.current()!;
      $(card, "span").textContent = item.text;
      card.className = "stmt";
      this.said.textContent = "";
      const drop = Math.max(0, sky.clientHeight - card.offsetHeight);
      const fall = this.reducedMotion ? null : card.animate([{ transform: "translateY(0)" }, { transform: `translateY(${drop}px)` }], { duration: fallMs(item.text), fill: "forwards", easing: "linear" });
      const bin = await new Promise<0 | 1 | null>((resolve) => {
        const done = (b: 0 | 1 | null) => {
          removeEventListener("keydown", onKey);
          pots.forEach((p) => (p.onclick = null));
          if (fall) fall.onfinish = null;
          resolve(b);
        };
        const onKey = (e: KeyboardEvent) => {
          if (e.repeat) return;
          if (["ArrowLeft", "KeyA", "Digit1", "Numpad1"].includes(e.code)) { e.preventDefault(); done(0); }
          else if (["ArrowRight", "KeyD", "Digit2", "Numpad2"].includes(e.code)) { e.preventDefault(); done(1); }
        };
        addEventListener("keydown", onKey);
        pots.forEach((p, i) => (p.onclick = () => done(i as 0 | 1)));
        if (fall) fall.onfinish = () => done(null);
      });
      fall?.pause();
      const toss = round.toss(bin);
      marked++;
      // the statement flies into the pot it was thrown at (or sinks where it landed), and that pot splashes
      const target = bin ?? toss.answer;
      const potBox = pots[target].getBoundingClientRect(), cardBox = card.getBoundingClientRect();
      const dx = potBox.left + potBox.width / 2 - (cardBox.left + cardBox.width / 2);
      const dy = potBox.top + potBox.height * 0.25 - (cardBox.top + cardBox.height / 2);
      const from = getComputedStyle(card).transform;
      fall?.cancel();
      if (!this.reducedMotion && bin !== null) {
        card.animate([{ transform: from === "none" ? "none" : from, opacity: 1 }, { transform: `${from === "none" ? "" : from} translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0 }], { duration: 280, easing: "ease-in", fill: "forwards" });
      } else card.classList.add("sunk");
      pots[target].classList.remove("splash-good", "splash-bad");
      void pots[target].offsetWidth;
      pots[target].classList.add(toss.right ? "splash-good" : "splash-bad");
      this.setPips(game.items.length, round.right, marked);
      const truth = game.bins[toss.answer].toLowerCase();
      if (toss.right) {
        hooks.right?.(round.right - 1);
        this.said.className = "said good";
        this.said.textContent = `Right! That one is ${truth}.`;
      } else {
        hooks.wrong?.();
        this.said.className = "said bad";
        this.said.textContent = `${bin === null ? "It landed." : "Not quite."} "${item.text}" is ${truth}.`;
      }
      await wait(toss.right ? 900 : 2600);
      card.getAnimations().forEach((a) => a.cancel());
    }
    card.hidden = true;
    this.said.className = "said";
    this.said.textContent = round.right === game.items.length ? `All ${round.right} sorted. The candle catches.` : `You sorted ${round.right} of ${game.items.length}. The candle catches anyway.`;
    return { right: round.right, of: game.items.length };
  }

  /** The order game: pick the items first to last. A wrong pick shakes and stays; nothing is lost. */
  private async order(game: OrderGame, hooks: GameHooks): Promise<GameResult> {
    const round = new OrderRound(game.items.length);
    const dealt = deal(game.items.length);
    this.board.className = "board";
    this.board.innerHTML = `
      <ol class="slots"></ol>
      <div class="pile" role="group" aria-label="Pick the next one"></div>`;
    const slots = $(this.board, ".slots");
    slots.innerHTML = game.items.map((_, i) => `<li><span class="n">${i + 1}</span><span class="t">${i === 0 ? game.ends[0] : i === game.items.length - 1 ? game.ends[1] : ""}</span></li>`).join("");
    const pile = $(this.board, ".pile");
    const buttons = dealt.map((item, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.item = String(item);
      b.style.setProperty("--i", String(k));
      b.innerHTML = `<b><i>${k + 1}</i></b><span></span>`;
      ($(b, "span")).textContent = game.items[item];
      pile.append(b);
      return b;
    });
    let sel = 0;
    const live = () => buttons.filter((b) => !b.hidden);
    const mark = () => buttons.forEach((b, i) => b.classList.toggle("sel", i === sel));
    const move = (step: number) => {
      const l = live();
      const at = l.indexOf(buttons[sel]);
      sel = buttons.indexOf(l[(at + step + l.length) % l.length]);
      mark();
      buttons[sel].focus({ preventScroll: true });
    };
    mark();
    buttons[0].focus({ preventScroll: true });
    this.setPips(game.items.length, 0);
    await new Promise<void>((resolve) => {
      const pick = (k: number) => {
        const b = buttons[k];
        if (!b || b.hidden) return;
        const item = Number(b.dataset.item);
        const res = round.pick(item);
        if (res.right) {
          hooks.right?.(round.placed - 1);
          const li = slots.children[item] as HTMLElement;
          li.classList.add("filled");
          ($(li, ".t")).textContent = game.items[item];
          b.hidden = true;
          this.setPips(game.items.length, round.placed, round.placed);
          this.said.className = "said good";
          this.said.textContent = round.done() ? "" : `Yes. Now number ${round.placed + 1}.`;
          if (round.done()) {
            removeEventListener("keydown", onKey);
            return resolve();
          }
          if (k === sel) move(1);
        } else {
          hooks.wrong?.();
          b.classList.remove("nope");
          void b.offsetWidth;
          b.classList.add("nope");
          this.said.className = "said bad";
          this.said.textContent = `Not that one yet. Find number ${round.placed + 1}.`;
        }
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const n = Number(e.key);
        if (n >= 1 && n <= buttons.length) pick(n - 1);
        else if (["ArrowDown", "ArrowRight", "KeyS", "KeyD"].includes(e.code)) move(1);
        else if (["ArrowUp", "ArrowLeft", "KeyW", "KeyA"].includes(e.code)) move(-1);
        else if (isGo(e)) pick(sel);
        else return;
        e.preventDefault();
      };
      setTimeout(() => addEventListener("keydown", onKey), ARM_MS);
      buttons.forEach((b, k) => {
        b.addEventListener("click", (e) => { if (e.detail > 0) pick(k); });
        b.addEventListener("pointerenter", () => { sel = k; mark(); });
      });
    });
    this.board.classList.add("done");
    this.said.className = "said";
    this.said.textContent = round.slips === 0 ? "In order, first try. The candle catches." : `In order, with ${round.slips} ${round.slips === 1 ? "slip" : "slips"}. The candle catches.`;
    const right = Math.max(0, game.items.length - round.slips);
    this.setPips(game.items.length, right, game.items.length);
    return { right, of: game.items.length };
  }
}
