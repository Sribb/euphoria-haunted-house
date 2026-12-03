# Devpost submission draft

Paste each part into the matching Devpost field. Parts marked **FILL IN** need facts only you have.

## Project name

Euphoria Haunted House

## Elevator pitch (short tagline)

Investing feels scary, so we made it literally scary. Explore a haunted 3D pixel-art house, solve each ghost's clues, and beat it in a boss battle where every attack is a real question about money.

## Category

Costume Contest

## Bonus prizes to tick

- **Best Startup Project.** Confirm you are a founder of Euphoria. Website: https://euphoriainv.com. **FILL IN** your LinkedIn profile on the form (it is private to judges).
- **Best Demo.** No extra steps.
- **Social Blitz** and **Bonus Blog.** Only tick these after the posts in `docs/writeups/` are published. Add their links.
- **Best Student Project.** Only if every team member is a student. **FILL IN** school, year, degree, student email and LinkedIn for each member on the form.

## Links

- GitHub: https://github.com/Sribb/euphoria-haunted-house
- Working app: https://euphoria-haunted-house.vercel.app (no login needed)
- Demo video: **FILL IN** the public YouTube link. The 2:25 cut is ready at `~/Organized/Projects/euphoria-haunted-video/euphoria-haunted-house-demo.mp4`; upload steps are in `docs/demo-video-script.md`. The same file is attached to the GitHub release: https://github.com/Sribb/euphoria-haunted-house/releases/tag/v1.0.0

## About the project

### Inspiration

We run Euphoria, an app that teaches teenagers to invest. The thing we hear most is that investing feels scary: the words, the charts, the fear of losing money. For Kiroween we took that literally. What if the fear was a haunted house, and every ghost in it was someone who got money wrong? The ghosts do fight back, but the only way to win is to understand what they never did, and that is what sets them free.

### What it does

Euphoria Haunted House is a 3D pixel-art game that runs in the browser, on desktop and on a phone.

- You walk a dark room with a lantern. Moonlight comes through arched windows, jack-o'-lanterns flicker, and a ghost blocks the door.
- The title screen is the house itself, seen from outside at night and slowly circling, with one window lit for every ghost you have already freed. Press "Enter the house" and the camera walks up to the front door as it swings open, and you are inside.
- The first room teaches the game as you play: one short line at a time (walk, find a clue, light the candles, face the ghost, take the door), moving on as you do each thing. It can be skipped.
- Three glowing wisps mark things the ghost left behind: a drawer, two portraits, a grandfather clock. Each lights one of the room's three candles. One plays a short fullscreen pixel movie of the lesson's story. The others are quick clue games made from the lesson's own practice steps: statements fall toward a True cauldron and a False cauldron and you throw each one before it lands, or you pick the lesson's items in order (who gets paid first when a company is in trouble, safest to wildest, least spread out to most).
- With all three candles lit, the ghost fights back in a turn-based boss battle. You and the ghost each have a health bar. Each turn the ghost attacks with a real question from the lesson, named like a move ("The Miser used Locked Drawer!"), and your answers are your moves. A right answer is a hit. A wrong answer hits your lantern, the ghost lunges, the room flickers, the ghost explains the mistake, and the question comes back later. If your lantern goes out, Atlas, Euphoria's guide, relights it, because wrong answers should teach, not punish.
- When the ghost is freed, warm light fills the room, the door unseals, and you walk into the next room.
- Press M, or tap the map icon, for the mansion map: a cutaway of the house where freed rooms glow candle gold with their ghost at peace, your room is marked, and rooms still ahead are dark and nameless. One line always says what to do next.
- Finish the house and the end card shows what each ghost taught you and your first-try score. "Share your result" turns it into a picture of the five freed ghosts with the score, ready for the phone's share sheet. The link it shares carries the score, so the friend who opens it sees "A friend got 10 of 11 right on the first try. Can you beat it?" on the title screen.

All five rooms are playable today. The Foyer teaches what investing is, with the Miser, who hid every dollar in a drawer and watched it buy less each year. The Cellar teaches risk and reward, with the Gambler, who bet everything on one stock. The Clock Tower teaches compound interest, with the Clockmaker, who always meant to start tomorrow. The Portrait Gallery teaches stocks versus bonds, with the Duchess, who never learned who gets paid first. The Kitchen teaches diversification, with the Cook, who carried every egg he owned in one basket.

The spooky design is not decoration. Light is the progress bar. The ghost's mood is the feedback. The flicker on a wrong answer is the moment the lesson lands.

### How we built it

- **A 3D scene drawn as pixel art.** We render a three.js scene at a low resolution with toon shading, then a composite pass adds outlines, moonlit rim light and a violet and warm colour grade, and snaps every pixel to one Halloween palette. The camera is orthographic, tilted to a 3-4-5 angle and snapped to the pixel grid, so every texel lands on exactly one screen pixel.
- **2D sprites in a 3D world.** The player and the ghosts are pixel sprites that always face the camera. All of the art is plain text: rows of characters plus a palette, generated by scripts and passed through a pixel-art fixer that checks the grid, removes stray pixels and adds a moonlit edge.
- **Euphoria's own lessons, in costume.** The movies are Euphoria's story lessons, played on Euphoria's story engine and dressed for Halloween: summer greens become autumn rust, and each scene gets bats, jack-o'-lanterns, gravestones and fog. Every question in a battle is one of the lesson's own quiz questions, cut down to a line or two so it reads at a glance, with the lesson's answers in the lesson's order and the lesson's correct answer.
- **Sound with no files.** The drone, wind, footsteps and the music-box score are all synthesised live with the Web Audio API.
- **Rooms as data.** A room is a 3D build plus a script, so adding a lesson means adding one room. Its clue games are built from the lesson's own practice steps, and a check fails the build if a game points at text the lesson does not have.

- **Kiro for the parts that needed rigour.** Kiro wrote the agent hooks, a property-based test suite from a reviewed spec, the mansion map's spec and state logic, and the boss battle's spec and rules. See "How Kiro was used" below.

### Challenges we ran into

- **Light in three.js is divided by pi.** Our first room rendered almost black. Ambient and moon light needed values about three times larger than they looked like they should.
- **A hanging chandelier looked like junk on the rug.** With a top-down camera, anything hanging in the middle of a room lands on the floor on screen. We replaced it with a warm light that swells through the room when the ghost is freed.
- **Moonlight spilled over the back wall** and drew a hard bright band across the floor. Lowering the moon made the wall's shadow cover the floor, and made the window beams longer and more dramatic.
- **Bright gold snapped to mint green.** The palette snap picked the nearest colour, and for over-lit gold that was a green. We removed the greens from the 3D palette, because nothing in the rooms is green.
- **The first playthrough took about fifteen minutes.** Fifteen unskippable movies and fifteen questions was too long. We kept six of the story movies (one per room, two in the Clock Tower), turned the other nine clues into games built from the same lessons, and cut each ghost to two questions (the last ghost asks three). A room now takes a minute or two.
- **A phone on its side is only about 360 pixels tall.** A first-time playtest on a desktop, an upright phone and a sideways phone found four screens that did not fit: the how-to-play card, the sort game's Continue button, the battle's health plates and the battle camera on an upright phone. A second pass through all five rooms found two more (the four-item order games, and the Clockmaker's long name on his plate). We fixed all six and added browser checks for the sideways phone.
- **The lesson questions were too long for a battle.** Euphoria's quizzes run up to 300 characters, with explanations up to 450. We cut each one to a line or two, kept the answers in the lesson's order and the lesson's correct answer, and added a length limit and a build check so they stay short and stay matched to their lesson. Checking the maths while cutting found three mistakes in the lesson text, which the short versions fix: a 2008 question whose explanation worked out to a 13% loss but marked 22% as right, a wrong-answer explanation that began "Correct!", and a claim about "five years later" that only holds ten years later.
- **Reskinning without redrawing.** Euphoria's story art uses its own colours, so a simple palette swap matched nothing. We shift every green toward autumn by hue instead, which reskins any scene without touching its drawing.

### Accomplishments that we're proud of

- A 3D room that reads as hand-made pixel art, with real moonbeams through real window openings.
- Lessons that play as short movies and quick games, then come back as a boss battle.
- A complete loop that works on a phone, with keyboard and touch controls and a reduced-motion mode.
- Being honest about reuse: the README lists exactly what came from Euphoria and from our earlier work.

### What we learned

Fear is a good teacher when it has a shape. A ghost who lost his savings to inflation is easier to remember than a paragraph about inflation. We also learned that atmosphere has to carry information to earn its place: the darkness works because lighting a candle means you learned something.

### What's next for Euphoria Haunted House

- More rooms, for the next unit of Euphoria's lessons.
- A teacher mode, so a class can play the house together and see which questions trip people up.
- Bringing the best of it back into Euphoria as a seasonal lesson mode.

## Built with

Kiro (CLI, specs, steering, hooks), TypeScript, three.js, Vite, Vitest, fast-check, Web Audio API, Python (art generators), Vercel.

## How Kiro was used (required write-up)

**Read this before you paste it.** Every fact below is true and can be checked in the repo. Change the wording so it sounds like you, but do not add anything that did not happen.

**The honest setup.** The game itself (five rooms, the renderer, the cutscenes, the UI) was built with Claude Code before Kiro joined. On November 28 we brought in Kiro CLI 3.7.0 and ran it headless (`kiro-cli chat --v3 --no-interactive`). Claude Code drove it: it wrote each prompt, read every spec before approving it, and checked every result. Kiro did the building in each Kiro commit; the commit messages say what Claude changed in review. We used the Free tier, so every run had to count.

**Steering.** The five docs in `.kiro/steering/` (product, tech, structure, pixel art, UI style) load into every Kiro session. Before Kiro built anything, we asked it which rule mattered most. It picked "keep every pixel in the scene palette", because breaking it never throws an error, it just looks wrong. Kiro followed the steering throughout: it kept every file under the 500-line limit, noted its change to a file reused from Euphoria in that file's header and the README, and built the lesson check around the rule that lesson text is never rewritten.

**Agent hooks.** Kiro wrote the hooks in `.kiro/hooks/` and the scripts they run. After every file Kiro saves, they run the typecheck, a lesson-integrity check (`npm run check:lessons`: every question must point at real lesson text) and the 500-line limit. We logged every save event Kiro raised (54 in the spec session) and found a gap: in the coding run Kiro changed source files through shell commands, and file-save hooks never see those, so the three checks never ran on the new code. We told Kiro to edit only with its file tools so the hooks would run, and it used the shell again. So Kiro wrote a fourth hook, `checks-on-stop.json`, that runs every check when it finishes a turn and sends it back to fix a failure, at most twice per session. Review found that Kiro's first version would never have loaded (wrong file format) and would have switched itself off for good after two turns, so we fixed both and tested the failure path before committing it.

**Spec-driven development: property-based tests.** Kiro wrote `.kiro/specs/property-tests/` in requirements-first spec mode: 7 requirements in EARS form, a design with 17 numbered correctness properties, and 9 tasks. We reviewed it twice before any code was written, and the reviews changed the plan:

- Requirements: test saves that have the right keys but the wrong types, and test `shade()` with swaps of any length.
- Design: the first design tested a copy of the encounter queue, which would prove nothing about the game. Kiro moved the real queue into `src/game/encounter.ts` so the game and the tests run the same code. We also asked it to run every property against today's code first and write down what failed before fixing anything.

Kiro then pulled four small pure functions out of the game (save parsing, movement, the question queue, the camera snap) and wrote 19 properties with Vitest and fast-check. They now run in `npm test` before the browser playthrough.

**What the properties caught.** These are listed in the spec's Findings.

- `shade()`, the helper that makes a sprite's glow frames, could blank a pixel (a swap to an empty string) or fill a see-through one (a swap of `.`). No sprite in the game did either yet. Now it cannot happen.
- The save loader trusted whatever was in local storage. A save with the room stored as text, `"1"`, loaded the Cellar, and the next-room math then gave `"11"`, so the game would have jumped to the end card with three rooms unplayed. A save with `"freed": "yes"` opened the door without a single question. Kiro replaced the check with a strict parser.
- Review caught one mistake of Kiro's own: when it moved the movement code, the player no longer stopped at walls (the walk animation kept playing). Kiro fixed it and added a property that would have caught it.

**Spec-driven development: the mansion map.** For the visible feature we tried Kiro's Quick Spec, which writes requirements, design and tasks in one pass. We answered its questions up front in the prompt, then reviewed the three documents before any code: the next-step line would have read "in the The Foyer", the property tests were marked optional, and one browser check contradicted itself. Kiro then wrote `mapState()`, the pure function that turns the save into each room's state, and 7 fast-check properties for it (rooms before yours are freed, rooms after are locked, exactly one room is yours, the next step names the right room). Those are in the game as Kiro wrote them. Kiro's free credits ran out at the end of that build, and its overlay only drew a static picture, so Claude Code finished the drawing, the input handling and the browser checks in review. The `tasks.md` file lists exactly which task each of us did.

**Spec-driven development: the boss battle.** When Kiro's free credits renewed on December 1, we used them on the biggest new system. Kiro wrote `.kiro/specs/boss-battle/` as a Quick Spec, then `src/game/battle.ts`: the ghost loses one health per right answer, a wrong answer costs your lantern one and sends the question to the back (reusing the existing queue, not a copy), a lantern at zero is relit to full, and bad input changes nothing. Its 12 property tests check every rule, and Kiro caught and fixed a wrong guard in one of its own properties. We fixed the interface in the prompt so the battle screen could be built at the same time, and Kiro's code is in the game as it wrote it. The run used 5.4 credits.

**What we learned about Kiro.** The review gates were the most useful part. Reading `requirements.md` before any code existed is where we added the two cases that later found real bugs: "a save can be any JSON value" and "a swap can be any string". Property tests are only worth something when they run the shipped code, not a copy of it. And hooks need the right trigger: file-save hooks miss edits made through the shell, so a check at the end of each turn is the safety net.

**The full record.** Every Kiro run, with the exact prompt, the credits it used, what came back and what review changed, is in `docs/kiro-log.md` in the repo.

**Kiro surfaces used.** Kiro CLI (V3 agent, headless, spec mode and default mode), steering, hooks, specs (requirements-first and Quick Spec) and property-based testing. We did not use the IDE, Web, Crew or powers.
