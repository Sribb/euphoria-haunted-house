# Euphoria Haunted House

**Investing feels scary. So we made it literally scary, then made it make sense.**

[![Play it in your browser](https://img.shields.io/badge/play-in%20your%20browser-F2A33A?style=for-the-badge)](https://euphoria-haunted-house.vercel.app)
[![Watch the demo](https://img.shields.io/badge/watch-the%202%3A25%20demo-7B3FE4?style=for-the-badge)](https://github.com/Sribb/euphoria-haunted-house/releases/tag/v1.0.0)
[![Kiroween 2026](https://img.shields.io/badge/Kiroween-2026-D63A3A?style=for-the-badge)](https://kiroween.devpost.com)

[![Built with Kiro](https://img.shields.io/badge/built%20with-Kiro-5B2BB5)](docs/kiro-log.md)
[![Tests](https://img.shields.io/badge/tests-55%20unit%20%C2%B7%2064%20in%20the%20browser-3BB273)](#run-it-locally)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![three.js](https://img.shields.io/badge/three.js-0.187-black)
[![MIT license](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

<a href="https://euphoria-haunted-house.vercel.app"><img src="docs/media/house.gif" alt="The haunted house at night, rendered in the game's own engine: lightning strikes, the five room windows light one by one, and the camera pushes in through the front door" width="100%"></a>

A haunted 3D pixel-art house you explore with a lantern. Every room is a real investing lesson from [Euphoria](https://euphoriainv.com), the investing app for teens. Find what each ghost left behind through short movies and quick clue games, then beat the ghost in a turn-based boss battle where every attack is a real question about money.

[**Play it in your browser**](https://euphoria-haunted-house.vercel.app) (no install, no login, works on a phone) · [**Watch the 2:25 demo**](https://github.com/Sribb/euphoria-haunted-house/releases/tag/v1.0.0) · Built for [Kiroween 2026](https://kiroween.devpost.com), Costume Contest category · MIT licensed

**For judges, in two minutes:** [play it](https://euphoria-haunted-house.vercel.app) (the Foyer takes about two minutes, no login) · [every Kiro run, with prompts and credits](docs/kiro-log.md) · [the property-tests spec](.kiro/specs/property-tests/) and [its Findings](.kiro/specs/property-tests/design.md#findings) · [the mansion-map spec](.kiro/specs/mansion-map/) · [the boss-battle spec](.kiro/specs/boss-battle/) · [the hooks](.kiro/hooks/) · [the steering](.kiro/steering/)

## How a room plays

1. **Explore.** Walk the dark room with your lantern. Moonlight falls through the windows and jack-o'-lanterns flicker.
2. **Find three clues.** Each glowing wisp marks something the ghost left behind, and each one lights one of the room's three candles. One plays a short fullscreen pixel movie of the lesson's story (the Clock Tower has two). The others are quick clue games built from the lesson's own practice steps: throw its true-or-false statements into the right cauldron before they land, or pick its items in order, first to last. A miss shows the right answer and costs nothing.
3. **Battle the ghost.** With all three candles lit, the ghost fights back in a turn-based boss battle. You and the ghost each have a health bar. Each turn it attacks with a question from the lesson ("The Miser used Locked Drawer!") and your answers are your moves. A right answer is a hit. A wrong one hits your lantern, the ghost lunges and the room dims, and the ghost explains why before the question comes back. If your lantern goes out, Atlas relights it: nobody loses for good.
4. **Set it free.** The ghost thanks you and rises away, warm light fills the room, and the door to the next room unseals.

| A clue game: true or false | A clue game: who gets paid first |
| --- | --- |
| ![The sort game: true-or-false statements fall toward a True cauldron and a False cauldron, and a miss shows the truth](docs/media/sort.gif) | ![The order game: bondholders, preferred and ordinary shareholders picked in the order they get paid](docs/media/order.gif) |

<p align="center"><img src="docs/media/battle.gif" alt="The boss battle: the Miser attacks with a question, a wrong answer hits your lantern and he explains why, then a right answer is a direct hit" width="640"><br><em>The boss battle. "The Miser used Locked Drawer!" A wrong answer hits your lantern and he explains why. A right answer is a direct hit.</em></p>

The title screen shows the house from outside, slowly circling under the moon, with one window lit for every ghost you have set free. Press **M** (or tap the map icon) any time for the mansion map: freed rooms glow with their ghost at peace, your room is marked, and rooms ahead stay dark. Finish the house and the end card shows what each ghost taught you and your first-try score, and **Share your result** makes it a picture to post, with a link that challenges a friend to beat your score.

| The title screen | Exploring the Foyer |
| --- | --- |
| ![The title card beside the haunted house at night, in 3D pixel art](docs/media/title.png) | ![The Foyer by lantern light, with a glowing clue and the prompt to open the drawer](docs/media/explore.png) |
| **The boss battle** | **A clue's movie** |
| ![The Miser's attack hits your lantern after a wrong answer, and he explains why](docs/media/encounter.png) | ![A Halloween pixel movie of the lesson](docs/media/cutscene.png) |
| **The mansion map** | **The end card** |
| ![The mansion map: three rooms freed and lit, the Gallery marked, the Kitchen dark](docs/media/map.png) | ![The end card: the house at peace, 10 of 11 right on the first try](docs/media/end.png) |

## The rooms

| Room | Lesson | Ghost | Status |
| --- | --- | --- | --- |
| 1. The Foyer | Introduction to Investing | The Miser, who hid every dollar in a drawer | Playable |
| 2. The Cellar | Risk vs. Reward | The Gambler, who bet everything on one stock | Playable |
| 3. The Clock Tower | The Magic of Compound Interest | The Clockmaker, who always meant to start tomorrow | Playable |
| 4. The Portrait Gallery | Stocks vs. Bonds | The Duchess, who never learned who gets paid first | Playable |
| 5. The Kitchen | Diversification | The Cook, who carried every egg in one basket | Playable |

## Why the spooky design does a job

The Costume Contest asks for spooky design that improves the app. Every haunted effect here carries information:

<p align="center"><img src="docs/media/freed.gif" alt="The Miser is freed: warm light fills the Foyer and the door opens" width="640"></p>

- **Light is progress.** Each room starts dark, and each lesson you learn lights a candle. The HUD and the room both show it.
- **The ghost's mood is feedback.** Restless and red-eyed when you arrive, calm after a right answer, glowing when freed. Its health bar drains as you learn.
- **Wrong answers teach.** The room flickers, the ghost explains the mistake in the lesson's own words, and the question comes back.
- **Dread guides you.** The drone deepens and the edges of the screen darken as you near a restless ghost.

## Run it locally

```bash
npm install
npm run dev        # then open http://localhost:5173
npm run build      # typecheck and production build
npm test           # typecheck, 63 unit and property tests, then 77 checks in a real browser (needs Google Chrome)
npm run test:unit  # only the property tests (Vitest and fast-check)
npm run check:lessons  # checks every question and clue game still points at real lesson text
```

The property tests in `tests/unit/` throw thousands of generated inputs at the game's rules: the sprite mesher covers exactly the drawn pixels, `shade()` never changes a sprite's shape, a corrupted save always starts fresh, every missed question comes back, the player never walks into a wall, the camera snap never drifts more than half a pixel, every boss battle ends with the lantern never left at zero, and every clue game's statements and items are the lesson's own, in the lesson's order.

The browser test frees every ghost, walks through every door to the end card, plays both kinds of clue game and a full boss battle (with a knocked-out lantern), reloads mid-house to check the save, taps through an encounter on a phone-sized touch screen, and checks the clue arrow, the "More below" cue on small phones, that the how-to-play card, the clue games and the battle each fit a phone held sideways, the ghost's lunge and reduced motion. It also checks a first visit: the walk in through the front door (and that a key skips it), and each step of the Foyer's tutorial, on a laptop and on a phone.

<img src="docs/media/phone.gif" alt="The game on a phone: the Foyer with the touch controls, then the sort game played by tapping the cauldrons" width="220" align="right">

Controls: WASD or the arrow keys to move. E, Space or Enter to look at things and advance text. 1 to 4 to answer. In the sort game, the left arrow or 1 throws into True and the right arrow or 2 into False. M opens the mansion map. On a phone, drag on the left side of the screen to move, tap the button to act, and tap the map icon under the sound button for the map. The game respects reduced motion: it turns off shake, flicker and animation.

## How it is made

- **A 3D scene drawn as pixel art.** `src/game/pipeline.ts` renders the scene at a low resolution with toon shading, then a composite pass adds outlines, moonlit rim light, contact shadows and a violet and warm colour grade. It snaps every pixel to one Halloween palette. The orthographic camera is tilted to a 3-4-5 angle and snapped to the pixel grid, so textures show one texel per screen pixel and nothing shimmers.
- **The house from outside.** `src/game/exterior.ts` builds the mansion at night (the clock tower, a turret, the porch, graves, dead trees, bats) in the same pipeline, for the title screen and the trailer's opening shot (`tools/intro.html`).
- **Clue games and the boss battle.** `src/game/minigames.ts` builds each clue game from the lesson's practice steps and holds its rules; `src/ui/minigame.ts` plays it. `src/game/battle.ts` holds the battle's rules and `src/ui/battle.ts` draws it.
- **Characters are 2D sprites in the 3D world.** They always face the camera and snap to pixels (`src/game/billboard.ts`).
- **Rooms are data.** Each room is a 3D build (`src/game/foyer.ts`, `cellar.ts`, `clocktower.ts`, `gallery.ts`, `kitchen.ts`) plus a script (`foyer-script.ts` and so on) naming its ghost, lines, questions and movies. `src/game/rooms.ts` lists them in order.
- **The movies are Euphoria's own story lessons in costume.** `src/ui/movie.ts` plays them on Euphoria's story engine. `src/game/halloween.ts` turns summer into autumn and adds bats, jack-o'-lanterns, gravestones, cobwebs and fog.
- **Every question is a real Euphoria question, cut down for a battle.** Each ghost's questions point at a quiz in the lesson (`battleQuestion()` in `src/game/lesson.ts`), keep its answers in the same order, and always take the lesson's correct answer. The wording is shortened next to each room's code, and a length limit keeps it short. `npm run check:lessons` fails the build if a question stops lining up with its lesson. Shortening them also fixed three mistakes in the lesson text: an explanation whose own maths gave a different answer (2008, 60/40), a wrong-answer explanation that began "Correct!", and a "five years later" that is only true ten years later.
- **The way in.** "Enter the house" walks the camera up to the front door as it swings open (`src/game/walk-in.ts`; any key skips it), and the Foyer teaches the game one step at a time (`src/game/tutorial.ts`, shown by `src/ui/coach.ts`), until you leave the room or press Skip.
- **All art is text.** Sprites are ASCII rows plus a palette, generated by the scripts in `scripts/art/`. Every sprite passes through a pixel-art fixer (`scripts/art/fixer.py`) that checks the grid, removes stray pixels and adds a moonlit edge.
- **All sound is synthesised.** The drone, wind, clock, footsteps and the music-box score are generated live with the Web Audio API, so there are no audio files and no licensed music.

## Reused from Euphoria

This project is new for Kiroween 2026, but it reuses existing code and content from Euphoria, an investing app built by the same team before the hackathon. Everything listed here existed before October 30, 2026, except the two Tiny Why items, which were written in November 2026 for a different project.

| What | Where it is here | Where it came from |
| --- | --- | --- |
| Pixel art engine: sprite format, compiler, SVG renderer, editor logic, source writer | `src/lib/pixel/types.ts`, `compile.ts`, `svg.ts`, `palette.ts`, `PixelSprite.tsx`, `edit.ts`, `source.ts` | Euphoria web app, `src/lib/pixel/`, written July to November 2026 |
| Sprite helpers `s`, `shade`, `withRows` | `src/lib/pixel/helpers.ts` | Euphoria web app, `src/lib/pixel/sprites.ts` |
| Lesson content: Investing Fundamentals lessons 1 to 5 | `content/euphoria/investing-fundamentals-1-5.json` | Euphoria web app, `src/features/pathway/courses/investingFundamentals.ts`, exported to JSON |
| Story movie engine (timing, carry-over glides, label and caption swaps) | `src/lib/pixel/story/engine.ts`, `types.ts` | Euphoria web app, `src/lib/pixel/story/` (branch story-lessons), itself a port of the iPhone app's story player |
| Story art and cards for lessons 1 to 5 | `content/euphoria/if1-story.json` to `if5-story.json` | Euphoria web app, `src/features/pathway/story/lessons/`, exported to JSON |
| Pixel-art fixer passes (`true_res` grid recovery, `despeckle`, `rim_light`, `palettize`) | `scripts/art/fixer.py` | Tiny Why, Sriyan's video project, `channel/scripts/art/pixelpaint.py` |
| 3D pixel-art renderer (low-res toon render, outline and palette-snap composite) | `src/game/pipeline.ts` | Tiny Why, `studio/src/pixel3d/pipeline.ts`, which credits three.js RenderPixelatedPass (MIT) and the Project Shadowglass write-ups |

Changes made to reused files: `compile.ts` now defaults to the haunted palette. `pipeline.ts` is orthographic only, follows the window size, adds encounter effects (flash, exposure, vignette), and fixes a bug where outlines between two objects never drew. `helpers.ts`: `shade()` now always keeps transparent pixels and ignores a swap that is not exactly one character, so a swap can never change a sprite's shape. Kiro's property tests found both holes (see `.kiro/specs/property-tests/design.md`). Every reused file says where it came from in its header comment.

## New for Kiroween 2026

Everything not listed above, including the haunted palette, the 3D rooms, every ghost and haunted sprite, the movie player and the Halloween costume for the story scenes, the clue games, the boss battle, the house from outside, the room-to-room flow and saving, the shaped 3D props, the synthesised sound, the art generators, and the Kiro steering docs in `.kiro/`.

## How it was built

The starting setup (the engine import, the lesson export, this README and the first steering docs) was prepared with Claude Code on November 27, 2026. Rooms 1 to 5 (the Foyer, the Cellar, the Clock Tower, the Portrait Gallery and the Kitchen), the multi-room flow and the art fixer pass were also built with Claude Code that day.

On November 28, 2026, Kiro was brought in. Kiro CLI 3.7.0 ran headless, and Claude Code drove it: it wrote each prompt, reviewed every spec before approving it, and checked the results. Kiro built these, and each is in its own commit:

- **Agent hooks** in `.kiro/hooks/`: a typecheck, a lesson-text check and the 500-line limit on every source file Kiro saves with its file tools, plus all of those and the property tests whenever Kiro finishes a turn, which also catches files it changed through the shell.
- **The `property-tests` spec** in `.kiro/specs/property-tests/`: requirements, design and tasks, then 19 property tests with Vitest and fast-check. Its Findings list the bugs the properties found and how they were fixed.
- **The `mansion-map` spec** in `.kiro/specs/mansion-map/`: a Quick Spec, then `mapState()` and 7 more property tests. Kiro's free credits ran out at the end of that build, so the map's drawing and browser checks were finished in review; its `tasks.md` says who did each task.

On December 2, 2026, after Kiro's free credits renewed, Kiro wrote the **`boss-battle` spec** in `.kiro/specs/boss-battle/`: a Quick Spec, then `src/game/battle.ts` (health for the ghost and your lantern, the relight, first-try tracking, input checks) on the existing question queue, and 12 property tests. It caught and fixed a wrong guard in one of its own properties. Claude Code built the battle screen, the clue games, the house from outside and the shorter rooms around it that day. A first-time playtest that evening, on a desktop, an upright phone and a phone on its side, found four layout problems on small screens (the how-to-play card opening at its bottom, the sort game's Continue below the screen, your health plate covering the sound button, and the battle camera cropping the ghost's hat on an upright phone). A second pass through all five rooms found two more: the four-item order games ran off a sideways phone, and the Clockmaker's long name ran into your plate. All six are fixed, and the sideways phone has browser checks of its own.

Every Kiro run, with its prompt, its credits, what came back and what review changed, is in [`docs/kiro-log.md`](docs/kiro-log.md).

The `.kiro/steering/` docs describe the product, the stack, the structure, the pixel-art rules and the UI style, and Kiro loads all of them in every session.

## Credits

The interface art comes from four CC0 (public domain) packs, recoloured to the haunted palette. Each pack's source page, license and colour mapping are in `assets/third-party/*/SOURCE.md`.

- Gilded frames, buttons, the name plate and the answer pointer: [Tiny RPG Dragon Regalia GUI](https://opengameart.org/content/tiny-rpg-dragon-regalia-gui) by Gabriel "tiopalada" Lima.
- Iron, dialog and answer frames, and the divider: [Fantasy UI Borders](https://opengameart.org/content/fantasy-ui-borders) by Kenney.
- The bone frame and the icons: [1-Bit Graveyard pack](https://opengameart.org/content/1-bit-graveyard-pixel-art-asset-pack) by Fava Beans.
- The bone hand cursor: [Spooky Cursors Pack, Vol. 1](https://opengameart.org/content/spooky-cursors-pack) by Tisroc.

The fonts are loaded from Google Fonts under the SIL Open Font License: Jacquard 24, Jacquard 12 and Jersey 10 by Sarah Cadigan-Fried, and Press Start 2P by CodeMan38.

## License

MIT. See [LICENSE](LICENSE). Third-party assets, if any, keep their own licenses, listed in `assets/third-party/*/SOURCE.md`.
