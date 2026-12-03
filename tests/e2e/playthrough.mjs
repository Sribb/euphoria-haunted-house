// End-to-end check. Plays the whole house in a real browser against a dev server it starts itself:
//   1. frees the ghost in each of the five rooms and walks through every door to the end card,
//   2. reloads mid-house and expects to resume in the right room,
//   3. on a phone-sized touch screen, taps quickly through a ghost's intro and expects no answer
//      to be chosen by a stray tap.
// It uses the dev-only hooks on `window.__game` (light the candles, teleport, read the answer key),
// so it skips the clue movies; the clue games and the boss battle have checks of their own. Needs Google Chrome installed. Run: npm run test:e2e
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { shortScreens } from "./short-screens.mjs";
import { entered, firstVisit } from "./first-visit.mjs";

const server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 5199 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });

const failures = [];
const check = (ok, msg) => {
  console.log((ok ? "PASS " : "FAIL ") + msg);
  if (!ok) failures.push(msg);
};

const ROOMS = [
  ["foyer", "The Foyer"],
  ["cellar", "The Cellar"],
  ["clocktower", "The Clock Tower"],
  ["gallery", "The Portrait Gallery"],
  ["kitchen", "The Kitchen"],
];

/** Opens the game with empty storage and gets past the title and the intro card. */
const start = async (page, tap = false) => {
  const press = (sel) => (tap ? page.tap(sel) : page.click(sel));
  await page.goto(base, { waitUntil: "load" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  await press("#start");
  await entered(page);
  if (await page.isVisible("#intro")) await press("#begin");
};

const playthrough = async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const state = () => page.evaluate(() => window.__game.state);
  const advance = async () => {
    for (let i = 0; i < 12 && (await page.isVisible("#dialog")); i++) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(220);
    }
  };
  await start(page);
  for (let i = 0; i < ROOMS.length; i++) {
    const [key, name] = ROOMS[i];
    check((await state()).room === key, `in ${name}`);
    check((await page.textContent("#room-name")) === name && (await page.textContent("#room-num")) === `Room ${i + 1} of ${ROOMS.length}`, `the HUD names ${name}, room ${i + 1} of ${ROOMS.length}`);
    await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
    await page.waitForTimeout(500);
    await page.keyboard.press("KeyE");
    await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
    await advance();
    for (const answer of await page.evaluate(() => window.__game.answerKey())) {
      await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 5000 });
      await page.waitForTimeout(120);
      await page.keyboard.press(String(answer + 1));
      await page.waitForTimeout(250);
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      await page.keyboard.press("Space");
      await page.waitForTimeout(350);
    }
    await advance();
    await page.waitForTimeout(2600);
    const s = await state();
    check(s.freed && s.door, `${name}: the ghost is freed and the door is open`);
    await page.evaluate(() => window.__game.teleport(0, -6.6));
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(1200);
    await page.keyboard.up("KeyW");
    await page.waitForTimeout(2200);
    if (i < ROOMS.length - 1) {
      const after = await state();
      check(after.room === ROOMS[i + 1][0] && after.lit === 0 && !after.freed, `the door leads to ${ROOMS[i + 1][1]}, dark and unsolved`);
    } else {
      check(await page.isVisible("#end"), "the end card shows after the last room");
      // Share your result: a laptop gets a 1200x630 picture of the freed ghosts and the score
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), page.click("#share")]);
      const png = await dl.createReadStream().then((st) => new Promise((ok) => { const parts = []; st.on("data", (d) => parts.push(d)); st.on("end", () => ok(Buffer.concat(parts))); }));
      const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
      check(dl.suggestedFilename() === "euphoria-haunted-house.png" && w === 1200 && h === 630, `Share your result saves a ${w}x${h} picture of the freed house`);
    }
  }
  await page.evaluate(() => localStorage.setItem("euphoria-haunted-v2", JSON.stringify({ room: 1, found: ["crate"], freed: false })));
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(600);
  const resumed = await state();
  check(resumed.room === "cellar" && resumed.lit === 1, `a reload resumes in the Cellar with one candle lit (room ${resumed.room}, lit ${resumed.lit})`);
  check(errors.length === 0, `no console errors ${errors.slice(0, 3).join(" | ")}`);
  await page.close();
};

const touchSafety = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await start(page, true);
  let stray = 0;
  for (let run = 0; run < 3; run++) {
    await page.evaluate(() => { window.__game.room(0); window.__game.lightAll(); window.__game.teleport(0, -3.4); });
    await page.waitForTimeout(600);
    await page.tap("#act");
    await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
    // tap low on the screen, where the answers will appear, as fast as a real thumb
    for (let i = 0; i < 14 && (await page.isHidden("#battle")); i++) {
      await page.touchscreen.tap(195, 700 + (i % 3) * 30);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(700);
    const marked = await page.$$eval("#battle .options button.right, #battle .options button.wrong", (b) => b.length);
    const open = await page.$$eval("#battle .options button:not([disabled])", (b) => b.length);
    if (marked > 0 || open === 0) stray++;
    // back to the title for the next run (the intro card only shows the first time)
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
    await page.tap("#start");
    await entered(page);
  }
  check(stray === 0, `on a phone, tapping through the ghost's intro never picks an answer (${stray} of 3 runs did)`);
  await ctx.close();
};

/** On a phone, an edge arrow points to the nearest clue that is out of view, and goes once all are found. */
const cluePointer = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await start(page, true);
  // the far right of the Foyer: on a phone every clue is out of view to the left from here
  await page.evaluate(() => window.__game.teleport(8, 5));
  await page.waitForTimeout(600);
  const box = await page.evaluate(() => {
    const el = document.getElementById("clue-pointer");
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect(), hud = document.getElementById("hud").getBoundingClientRect();
    return { l: r.left, t: r.top, r: r.right, b: r.bottom, hudBottom: hud.bottom, left: el.style.transform.includes("rotate(180deg)") };
  });
  check(!!box && box.left, "on a phone, an arrow at the left edge points to clues that are out of view to the left");
  if (box) {
    check(box.l >= 0 && box.r <= 390 && box.t >= box.hudBottom && box.b <= 844 - 100, `the arrow stays on screen, under the HUD and above the thumb controls (${Math.round(box.l)},${Math.round(box.t)})`);
  }
  await page.evaluate(() => window.__game.lightAll());
  await page.waitForTimeout(300);
  check(await page.isHidden("#clue-pointer"), "the arrow goes away once every clue is found");
  await ctx.close();
};

/** A wrong answer makes the ghost lunge at the player and drift back; under reduced motion it stays put. */
const lunge = async (reduce) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: reduce ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  await start(page);
  await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(500);
  await page.keyboard.press("KeyE");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  for (let i = 0; i < 12 && (await page.isVisible("#dialog")); i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(220);
  }
  await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 5000 });
  const [key, count] = await page.evaluate(() => [window.__game.answerKey()[0], document.querySelectorAll("#battle .options button").length]);
  const home = (await page.evaluate(() => window.__game.state)).ghostHomeZ;
  await page.waitForTimeout(120);
  await page.keyboard.press(String(((key + 1) % count) + 1));
  let peak = 0;
  for (let i = 0; i < 12; i++) {
    peak = Math.max(peak, (await page.evaluate(() => window.__game.state)).ghostZ - home);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(700);
  const rest = Math.abs((await page.evaluate(() => window.__game.state)).ghostZ - home);
  if (reduce) check(peak < 0.01, `under reduced motion the ghost does not lunge (moved ${peak.toFixed(2)})`);
  else check(peak > 0.3 && rest < 0.02, `a wrong answer makes the ghost lunge (${peak.toFixed(2)} units) and return home`);
  await ctx.close();
};

/** Clue games: the order game and the sort game each light a candle, and a wrong move costs only a slip. */
const clueGames = async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  const kinds = await page.evaluate(() => window.__game.clueKinds());
  check(JSON.stringify(kinds) === JSON.stringify([["drawer", "movie"], ["portraits", "order"], ["clock", "sort"]]), "the Foyer's clues are a movie, an order game and a sort game");
  const open = async (id) => {
    const at = await page.evaluate((i) => window.__game.clueAt(i), id);
    await page.evaluate(([x, z]) => window.__game.teleport(x, z + 0.3), [at[0], at[2]]);
    await page.waitForTimeout(400);
    await page.keyboard.press("KeyE");
    await page.waitForSelector("#game:not([hidden]) .go:not([hidden])", { timeout: 5000 });
    await page.waitForTimeout(300);
    await page.keyboard.press("Enter");
  };
  const close = async () => {
    await page.waitForSelector("#game .go:not([hidden])", { timeout: 8000 });
    await page.waitForTimeout(300);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
  };
  // order: a wrong pick shakes and stays in the pile; picked in order, every slot fills
  await open("portraits");
  await page.waitForSelector("#game .pile button");
  await page.waitForTimeout(350);
  const items = await page.$$eval("#game .pile button", (bs) => bs.map((b) => Number(b.dataset.item)));
  await page.keyboard.press(String(items.findIndex((it) => it !== 0) + 1));
  await page.waitForTimeout(200);
  check((await page.$$("#game .pile button:not([hidden])")).length === items.length, "a wrong pick in the order game stays in the pile");
  for (let it = 0; it < items.length; it++) {
    await page.keyboard.press(String(items.indexOf(it) + 1));
    await page.waitForTimeout(150);
  }
  await page.waitForSelector("#game .go:not([hidden])");
  const filled = await page.$$eval("#game .slots li.filled", (l) => l.length);
  check(filled === items.length && /1 slip/.test(await page.textContent("#game .said")), `picked in order, all ${filled} slots fill and the one slip is counted`);
  await close();
  check((await page.evaluate(() => window.__game.state)).lit === 1 && !(await page.isVisible("#game")), "the order game closes and lights a candle");
  // sort: each statement thrown into its own cauldron
  await open("clock");
  for (const b of await page.evaluate(() => window.__game.gameKey("clock"))) {
    await page.waitForTimeout(500);
    await page.keyboard.press(b === 0 ? "ArrowLeft" : "ArrowRight");
    await page.waitForTimeout(1000);
  }
  await page.waitForSelector("#game .go:not([hidden])", { timeout: 6000 });
  check(/All 3 sorted/.test(await page.textContent("#game .said")), "sorting every statement right says so");
  await close();
  check((await page.evaluate(() => window.__game.state)).lit === 2, "the sort game lights the second candle");
  check(errors.length === 0, `no errors in the clue games ${errors.join(" | ")}`);
  await page.close();
};

/** The boss battle: the ghost's attack called by name, both health bars, and a knocked-out lantern relit. */
const bossBattle = async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await start(page);
  await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(500);
  await page.keyboard.press("KeyE");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  for (let i = 0; i < 6 && (await page.isVisible("#dialog")); i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(220);
  }
  const hp = (who) => page.getAttribute(`#battle .${who} .hp`, "aria-label");
  const qs = await page.evaluate(() => window.__game.questions());
  const turn = async (right) => {
    await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 5000 });
    await page.waitForTimeout(400);
    const shown = await page.textContent("#battle .question");
    const correct = qs.find((x) => x.prompt === shown).correct;
    await page.keyboard.press(String((right ? correct : (correct + 1) % 2) + 1));
    await page.waitForTimeout(1900);
  };
  const next = async () => {
    await page.keyboard.press("Space");
    await page.waitForTimeout(150);
    await page.keyboard.press("Space");
    await page.waitForTimeout(500);
  };
  await page.waitForSelector("#battle .options button:not([disabled])");
  check(/^the miser used locked drawer!$/i.test((await page.textContent("#battle .attack")).trim()) && (await hp("foe")) === "The Miser's health: 2 of 2" && (await hp("hero")) === "Your lantern: 3 of 3", "the battle names the ghost's attack and opens with both health bars full");
  await turn(false);
  check((await page.textContent("#battle .verdict")) === "Locked Drawer hits you!" && (await hp("hero")) === "Your lantern: 2 of 3" && (await hp("foe")) === "The Miser's health: 2 of 2", "a wrong answer hits your lantern, not the ghost");
  await next();
  await turn(false);
  await next();
  await turn(false);
  // finish typing the explanation, so its last line (the relight) is on screen
  await page.keyboard.press("Space");
  await page.waitForTimeout(250);
  check(/Atlas relit it/.test(await page.textContent("#battle .feedback")) && (await hp("hero")) === "Your lantern: 3 of 3", "a third miss knocks the lantern out, and Atlas relights it to full");
  await page.keyboard.press("Space");
  await page.waitForTimeout(500);
  await turn(true);
  check((await page.textContent("#battle .verdict")) === "A hit!" && (await hp("foe")) === "The Miser's health: 1 of 2", "a right answer is a hit on the ghost");
  await next();
  await turn(true);
  await next();
  for (let i = 0; i < 6 && (await page.isVisible("#dialog")); i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(600);
  check((await page.evaluate(() => window.__game.state)).freed, "draining the ghost's health frees it");
  await page.close();
};

/** Turning a phone sideways while a question is up must keep the whole panel on screen. */
const rotateMidQuestion = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await start(page, true);
  await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(600);
  await page.tap("#act");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  for (let i = 0; i < 14 && (await page.isVisible("#dialog")); i++) {
    await page.tap("#dialog");
    await page.waitForTimeout(260);
  }
  await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 6000 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  const top = await page.evaluate(() => document.querySelector("#battle .panel").getBoundingClientRect().top);
  check(top >= 0, `turning a phone sideways mid-question keeps the question on screen (panel top ${Math.round(top)})`);
  await ctx.close();
};

/** On a small phone held sideways a long question scrolls; a "More below" cue says so until the bottom is in view. */
const scrollCue = async () => {
  const ctx = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await start(page, true);
  await page.evaluate(() => { window.__game.room(4); window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(600);
  await page.tap("#act");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  for (let i = 0; i < 14 && (await page.isVisible("#dialog")); i++) {
    await page.tap("#dialog");
    await page.waitForTimeout(260);
  }
  await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 6000 });
  await page.waitForTimeout(300);
  const cue = () => page.evaluate(() => {
    const p = document.querySelector("#battle .panel");
    return { over: p.scrollHeight - p.scrollTop - p.clientHeight > 2, shown: getComputedStyle(document.querySelector("#battle .scroll-cue span")).display !== "none" };
  });
  const first = await cue();
  check(first.shown === first.over, `on a small phone held sideways, the "More below" cue shows exactly when the question panel has more to scroll (${first.over ? "it does" : "it fits"})`);
  await page.evaluate(() => { const p = document.querySelector("#battle .panel"); p.scrollTop = p.scrollHeight; });
  await page.waitForTimeout(150);
  check(!(await cue()).shown, "the cue goes once the bottom of the panel is in view");
  await ctx.close();
};

/** The mansion map: opens with M or the HUD button, shows every room's state, pauses the room, and fits a phone. */
const mansionMap = async () => {
  const SAVE = "euphoria-haunted-v2";
  // in house order (the plan draws the tower first, so sort by room number)
  const tiles = (page) => page.$$eval("#map .map-room", (els) => els.sort((a, b) => a.dataset.num - b.dataset.num).map((e) => ({
    key: e.dataset.key,
    state: ["freed", "current", "locked"].find((s) => e.classList.contains(`is-${s}`)),
    here: e.classList.contains("is-here"),
    name: e.querySelector(".map-room-name").textContent,
  })));
  const states = (t) => t.map((r) => `${r.state}${r.here ? "+here" : ""}`).join(" ");
  const next = (page) => page.textContent("#map-next-step");

  // a fresh house, in the Foyer
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  await page.waitForTimeout(400);
  await page.keyboard.press("KeyM");
  await page.waitForTimeout(250);
  let t = await tiles(page);
  check(await page.isVisible("#map") && t.length === 5, "M opens the mansion map, with all five rooms");
  check(states(t) === "current+here locked locked locked locked" && t.slice(1).every((r) => r.name === "???"),
    `at the start the Foyer is marked and the other four rooms are dark and nameless (${states(t)})`);
  check((await next(page)) === "Next: light the three candles in the Foyer.", `the map says what to do next (${await next(page)})`);
  check(await page.evaluate(() => document.activeElement?.id === "map-close"), "focus moves to the map's Close button");
  // the room is paused: walking does nothing, and E next to a clue does not start its movie
  const at = await page.evaluate(() => { const id = window.__game.clueIds()[0]; return window.__game.clueAt(id); });
  await page.evaluate(([x, , z]) => window.__game.teleport(x, z), at);
  const before = (await page.evaluate(() => window.__game.state)).player;
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyW");
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(300);
  const after = (await page.evaluate(() => window.__game.state)).player;
  check(Math.hypot(after[0] - before[0], after[2] - before[2]) < 0.01 && (await page.isHidden("#movie")), "while the map is open the player cannot move and E does not examine the clue");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  check(await page.isHidden("#map") && (await page.isHidden("#movie")) && (await page.evaluate(() => document.activeElement?.id === "view")),
    "Escape closes the map, the E pressed under it is dropped, and focus goes back to the room");
  // it cannot open while a ghost is talking
  await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(400);
  await page.keyboard.press("KeyE");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  await page.keyboard.press("KeyM");
  await page.waitForTimeout(250);
  check(await page.isHidden("#map"), "M does nothing while the ghost is talking");
  check(errors.length === 0, `no page errors on the map ${errors.slice(0, 2).join(" | ")}`);
  await ctx.close();

  // the two moments around a door, set up from a save
  const moment = async (save, viewport, touch) => {
    const c = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 3 : 1 });
    const p = await c.newPage();
    await start(p, touch);
    await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [SAVE, save]);
    await p.reload({ waitUntil: "load" });
    await p.waitForSelector("#start:not([disabled])", { timeout: 15000 });
    await (touch ? p.tap("#start") : p.click("#start"));
    await entered(p);
    await p.waitForTimeout(200);
    if (touch) await p.tap("#map-btn"); else await p.keyboard.press("KeyM");
    await p.waitForTimeout(250);
    return { c, p };
  };
  let m = await moment({ room: 0, found: [], freed: true }, { width: 1280, height: 800 }, false);
  t = await tiles(m.p);
  check(states(t) === "freed+here locked locked locked locked", `once the Foyer's ghost is free, the Foyer is lit and still marked (${states(t)})`);
  check((await next(m.p)) === "Next: walk through the open door to the Cellar.", `and the map points at the door (${await next(m.p)})`);
  await m.c.close();

  // on a phone, in the Cellar: the Map button opens it by tap, and the whole map fits the screen's width
  m = await moment({ room: 1, found: [], freed: false }, { width: 390, height: 844 }, true);
  t = await tiles(m.p);
  check(await m.p.isVisible("#map") && states(t) === "freed current+here locked locked locked" && t[0].name === "The Foyer",
    `on a phone the Map button opens it: the Foyer freed, the Cellar marked, three rooms dark (${states(t)})`);
  const fit = await m.p.evaluate(() => {
    const out = (el) => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5; };
    const btn = document.getElementById("map-btn").getBoundingClientRect(), mute = document.getElementById("mute").getBoundingClientRect();
    return {
      outside: [...document.querySelectorAll("#map .map-frame, #map .map-room")].filter(out).length,
      clipped: [...document.querySelectorAll("#map .map-room-name")].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      overlap: !(btn.top >= mute.bottom || btn.bottom <= mute.top || btn.left >= mute.right || btn.right <= mute.left),
      size: [Math.round(btn.width), Math.round(btn.height)],
    };
  });
  check(fit.outside === 0 && fit.clipped === 0, `on a 390 px phone every room fits the screen and no room name is cut off (${fit.outside} outside, ${fit.clipped} cut)`);
  check(!fit.overlap && fit.size[0] >= 56 && fit.size[1] >= 56, `the Map button is a full 56 px target clear of the Sound button (${fit.size.join("x")})`);
  await m.p.tap("#map-close");
  await m.p.waitForTimeout(300);
  check(await m.p.isHidden("#map"), "tapping Close map closes it");
  await m.c.close();
};

/** A friend's shared link (?beat=14-15) shows their score as a dare on the title card; a bad one shows nothing. */
const challenge = async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${base}?beat=14-15`, { waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  const text = await page.isVisible("#challenge") ? await page.textContent("#challenge") : "";
  check(text === "A friend got 14 of 15 right on the first try. Can you beat it?", `a shared link shows the friend's score on the title card (${text})`);
  await page.goto(`${base}?beat=99-2`, { waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  check(await page.isHidden("#challenge"), "a link with an impossible score shows nothing");
  await page.close();
};

try {
  await playthrough();
  await challenge();
  await clueGames();
  await bossBattle();
  await mansionMap();
  await rotateMidQuestion();
  await scrollCue();
  await shortScreens(browser, base, check);
  await firstVisit(browser, base, check);
  await touchSafety();
  await cluePointer();
  await lunge(false);
  await lunge(true);
} catch (e) {
  check(false, `the run stopped early: ${e.message.split("\n")[0]}`);
} finally {
  await browser.close();
  await server.close();
}
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nAll checks passed");
process.exit(failures.length ? 1 : 0);
