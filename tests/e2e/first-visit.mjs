// A first visit, added on December 3, 2026: "Enter the house" walks the camera in through the front door (any
// key skips it), and the Foyer then teaches the game one step at a time, until the player leaves the room or
// presses Skip. Called from playthrough.mjs with its browser, server address and check().

/** After "Enter the house": waits out the walk in, until the intro card or the room's HUD is up. */
export const entered = (page) =>
  page.waitForFunction(() => !document.getElementById("intro").hidden || !document.getElementById("hud").hidden, null, { timeout: 8000 });

const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const open = async (browser, base, opts) => {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base, { waitUntil: "load" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  return { ctx, page, errors };
};

const coach = (page) => page.evaluate(() => {
  const c = document.getElementById("coach");
  return { shown: !c.hidden, count: c.querySelector(".count").textContent, line: c.querySelector(".line").textContent };
});

export const firstVisit = async (browser, base, check) => {
  // the walk in, on a laptop
  let { ctx, page, errors } = await open(browser, base, { viewport: { width: 1280, height: 800 } });
  const t0 = Date.now();
  await page.click("#start");
  await page.waitForTimeout(700);
  const mid = await page.evaluate(() => ({ phase: window.__game.state.phase, intro: !document.getElementById("intro").hidden, dark: Number(getComputedStyle(document.getElementById("fade")).opacity) }));
  check(mid.phase === "title" && !mid.intro && mid.dark < 0.5, `"Enter the house" first walks up to the front door, with the house still in view (${JSON.stringify(mid)})`);
  await page.waitForSelector("#intro:not([hidden])", { timeout: 8000 });
  const took = Date.now() - t0;
  check(took > 2000 && took < 6000, `then the how-to-play card opens (${took} ms after the click)`);
  check((await page.evaluate(() => window.__game.state.phase)) !== "title", "with the Foyer behind the card, not the outside of the house");

  // the tutorial walks through the room
  await page.click("#begin");
  await page.waitForTimeout(400);
  let c = await coach(page);
  check(c.shown && c.count === "Tutorial 1 of 5" && /WASD/.test(c.line), `the Foyer opens with step 1 of the tutorial: how to walk (${c.count}: ${c.line})`);
  const at = await page.evaluate(() => window.__game.clueAt("drawer"));
  await page.evaluate(([x, z]) => window.__game.teleport(x, z + 0.8), [at[0], at[2]]);
  await page.waitForTimeout(200);
  c = await coach(page);
  check(c.count === "Tutorial 2 of 5" && /press E/.test(c.line), `once the player has walked, it points at the clues (${c.line})`);
  await page.evaluate(() => window.__game.lightAll());
  await page.waitForTimeout(200);
  c = await coach(page);
  check(c.count === "Tutorial 4 of 5" && /the Miser/.test(c.line), `with three candles lit, it sends the player to the ghost (${c.line})`);
  const boxes = await page.evaluate(() => ["#coach", "#hud .status", "#mute", "#map-btn"].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
  check(!boxes.slice(1).some((b) => overlap(boxes[0], b)), "the tutorial banner sits clear of the HUD, the Sound button and the Map button");
  await page.click("#coach .skip");
  await page.waitForTimeout(200);
  check(!(await coach(page)).shown, "Skip hides the tutorial");
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  await page.click("#start");
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  const t1 = Date.now();
  await entered(page);
  check(Date.now() - t1 < 1800, `any key skips the walk in (${Date.now() - t1} ms to the room)`);
  await page.waitForTimeout(400);
  check(!(await coach(page)).shown, "and a skipped tutorial stays skipped on the next visit");
  check(errors.length === 0, `no page errors on a first visit ${errors.slice(0, 2).join(" | ")}`);
  await ctx.close();

  // on a phone: the touch wording, clear of the HUD
  ({ ctx, page, errors } = await open(browser, base, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }));
  await page.tap("#start");
  await page.waitForSelector("#intro:not([hidden])", { timeout: 8000 });
  await page.tap("#begin");
  await page.waitForTimeout(400);
  c = await coach(page);
  const fit = await page.evaluate(() => ["#coach", "#hud .status", "#mute", "#map-btn"].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
  check(c.shown && /Drag on the left side/.test(c.line), `on a phone the tutorial says how to walk by touch (${c.line})`);
  check(fit[0].left >= 0 && fit[0].right <= 390 && !fit.slice(1).some((b) => overlap(fit[0], b)), "and fits the phone's width, clear of the HUD and its buttons");
  await ctx.close();
};
