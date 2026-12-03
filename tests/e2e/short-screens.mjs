// A phone on its side (667 by 375, the smallest common one): the how-to-play card, the sort game and the boss
// battle must each fit without scrolling. Found in a first-time playtest on December 2, 2026: the intro opened
// scrolled to its bottom, the sort game's Continue sat below the screen, and your health plate covered the
// sound button. A pass through all five rooms then found the four-item order games 34 pixels too tall and the
// Clockmaker's long name running into your plate. Called from playthrough.mjs with its browser, server address
// and check().
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export const shortScreens = async (browser, base, check) => {
  const vp = { width: 667, height: 375 };
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const box = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, sel);
  await page.goto(base, { waitUntil: "load" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#start:not([disabled])", { timeout: 15000 });
  await page.tap("#start");
  await page.waitForSelector("#intro:not([hidden])", { timeout: 8000 });
  await page.waitForTimeout(150);
  const top = await page.evaluate(() => document.getElementById("intro").scrollTop);
  check(top === 0 && (await box("#intro h2")).top >= 0 && (await box("#begin")).bottom <= vp.height, "on a phone on its side, the intro opens at its top with Start exploring on screen");
  await page.tap("#begin");
  await page.waitForTimeout(600);
  const at = await page.evaluate(() => window.__game.clueAt("clock"));
  await page.evaluate(([x, z]) => window.__game.teleport(x, z + 0.6), [at[0], at[2]]);
  await page.waitForTimeout(400);
  await page.tap("#act");
  await page.waitForSelector("#game:not([hidden]) .go:not([hidden])", { timeout: 6000 });
  await page.waitForTimeout(300);
  await page.tap("#game .go");
  for (const b of await page.evaluate(() => window.__game.gameKey("clock"))) {
    await page.waitForTimeout(700);
    await page.evaluate((bin) => document.querySelector(`#game .pot[data-bin="${bin}"]`).click(), b);
    await page.waitForTimeout(1000);
  }
  await page.waitForSelector("#game .go:not([hidden])", { timeout: 8000 });
  await page.waitForTimeout(300);
  check((await box("#game .go")).bottom <= vp.height && (await page.evaluate(() => document.getElementById("game").scrollTop)) === 0, "on a phone on its side, the sort game's Continue is on screen without scrolling");
  await page.tap("#game .go");
  await page.waitForTimeout(600);
  // the Cellar's order game has four items, the most of any
  await page.evaluate(() => window.__game.room(1));
  await page.waitForTimeout(1200);
  const barrels = await page.evaluate(() => window.__game.clueAt("barrels"));
  await page.evaluate(([x, z]) => window.__game.teleport(x, z + 0.6), [barrels[0], barrels[2]]);
  await page.waitForTimeout(400);
  await page.tap("#act");
  await page.waitForSelector("#game:not([hidden]) .go:not([hidden])", { timeout: 6000 });
  await page.waitForTimeout(300);
  await page.tap("#game .go");
  await page.waitForTimeout(400);
  const playing = await page.evaluate(() => document.getElementById("game").scrollTop === 0 && document.querySelector("#game .arena").getBoundingClientRect().bottom);
  for (let it = 0; it < 4; it++) { await page.tap(`#game .pile button[data-item="${it}"]`); await page.waitForTimeout(250); }
  await page.waitForSelector("#game .go:not([hidden])", { timeout: 6000 });
  await page.waitForTimeout(300);
  check(playing && playing <= vp.height && (await box("#game .go")).bottom <= vp.height, "on a phone on its side, a four-item order game fits, with Continue on screen at the end");
  await page.tap("#game .go");
  await page.waitForTimeout(600);
  // the Clock Tower: the longest ghost name
  await page.evaluate(() => window.__game.room(2));
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__game.lightAll(); window.__game.teleport(0, -3.4); });
  await page.waitForTimeout(400);
  await page.tap("#act");
  await page.waitForSelector("#dialog:not([hidden])", { timeout: 6000 });
  for (let i = 0; i < 8 && (await page.isVisible("#dialog")); i++) { await page.tap("#dialog"); await page.waitForTimeout(350); }
  await page.waitForSelector("#battle .options button:not([disabled])", { timeout: 8000 });
  await page.waitForTimeout(500);
  const hero = await box("#battle .hero");
  check(!overlap(hero, await box("#mute")) && !overlap(hero, await box("#battle .foe")), "on a phone on its side, your health plate clears the sound button and the Clockmaker's plate");
  await ctx.close();
};
