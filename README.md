# Euphoria Haunted House

**Investing feels scary. So we made it literally scary, then made it make sense.**

A haunted 3D pixel-art house you explore with a lantern. Every room is a real investing lesson from [Euphoria](https://euphoriainv.com), the investing app for teens. Find what each ghost left behind, watch the memories, then answer the ghost's questions to set it free.

[**Play it in your browser**](https://euphoria-haunted-house.vercel.app) · Built for [Kiroween 2026](https://kiroween.devpost.com), Costume Contest category · MIT licensed

![The Miser is freed: warm light fills the Foyer and the door opens](docs/media/freed.gif)

**For judges, in two minutes:** [play it](https://euphoria-haunted-house.vercel.app) (the Foyer takes about four minutes, no login) · [every Kiro run, with prompts and credits](docs/kiro-log.md) · [the property-tests spec](.kiro/specs/property-tests/) and [its Findings](.kiro/specs/property-tests/design.md#findings) · [the mansion-map spec](.kiro/specs/mansion-map/) · [the hooks](.kiro/hooks/) · [the steering](.kiro/steering/)

## How a room plays

1. **Explore.** Walk the dark room with your lantern. Moonlight falls through the windows and jack-o'-lanterns flicker.
2. **Find three clues.** Each glowing wisp marks something the ghost left behind. Look at it and a short fullscreen pixel movie plays the lesson. Then one of the room's three candles lights.
3. **Face the ghost.** With all three candles lit, the ghost will face you. Answer its questions. Every right answer knocks it back and drains its unrest. A wrong answer makes it lunge at you and the room dims, and the ghost explains why before asking again.
4. **Set it free.** The ghost thanks you and rises away, warm light fills the room, and the door to the next room unseals.

Press **M** (or tap the map icon) any time for the mansion map: freed rooms glow with their ghost at peace, your room is marked, and rooms ahead stay dark. Finish the house and the end card shows what each ghost taught you and your first-try score, and **Share your result** makes it a picture to post, with a link that challenges a friend to beat your score.

| Exploring the Foyer | A clue's movie |
| --- | --- |
| ![The Foyer, lit by a lantern and jack-o'-lanterns](docs/media/foyer.png) | ![A Halloween pixel movie of the lesson](docs/media/cutscene.png) |
| **Facing the Miser** | **The Cellar** |
| ![The encounter with the Miser](docs/media/encounter.png) | ![The Cellar, with its furnace and barrels](docs/media/cellar.png) |
| **The mansion map** | **The end card** |
| ![The mansion map: three rooms freed and lit, the Gallery marked, the Kitchen dark](docs/media/map.png) | ![The end card: the house at peace, 14 of 15 right on the first try](docs/media/end.png) |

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

- **Light is progress.** Each room starts dark, and each lesson you learn lights a candle. The HUD and the room both show it.
- **The ghost's mood is feedback.** Restless and red-eyed when you arrive, calm after a right answer, glowing when freed.
- **Wrong answers teach.** The room flickers, the ghost explains the mistake in the lesson's own words, and the question comes back.
- **Dread guides you.** The drone deepens and the edges of the screen darken as you near a restless ghost.

## Run it locally

```bash
npm install
npm run dev        # then open http://localhost:5173
npm run build      # typecheck and production build
npm test           # typecheck, the property tests, then a real browser plays all five rooms (needs Google Chrome)
npm run test:unit  # only the property tests (Vitest and fast-check)
npm run check:lessons  # checks every question still points at real lesson text
```

The property tests in `tests/unit/` throw thousands of generated inputs at the game's rules: the sprite mesher covers exactly the drawn pixels, `shade()` never changes a sprite's shape, a corrupted save always starts fresh, every missed question comes back, the player never walks into a wall, and the camera snap never drifts more than half a pixel.

The browser test frees every ghost, walks through every door to the end card, reloads mid-house to check the save, taps through an encounter on a phone-sized touch screen, and checks the clue arrow, the "More below" cue on small phones, the ghost's lunge and reduced motion.

Controls: WASD or the arrow keys to move. E, Space or Enter to look at things and advance text. 1 to 4 to answer. M opens the mansion map. On a phone, drag on the left side of the screen to move, tap the button to act, and tap the map icon under the sound button for the map. The game respects reduced motion: it turns off shake, flicker and animation.

## How it is made

- **A 3D scene drawn as pixel art.** `src/game/pipeline.ts` renders the scene at a low resolution with toon shading, then a composite pass adds outlines, moonlit rim light, contact shadows and a violet and warm colour grade. It snaps every pixel to one Halloween palette. The orthographic camera is tilted to a 3-4-5 angle and snapped to the pixel grid, so textures show one texel per screen pixel and nothing shimmers.
- **Characters are 2D sprites in the 3D world.** They always face the camera and snap to pixels (`src/game/billboard.ts`).
- **Rooms are data.** Each room is a 3D build (`src/game/foyer.ts`, `cellar.ts`, `clocktower.ts`, `gallery.ts`, `kitchen.ts`) plus a script (`foyer-script.ts` and so on) naming its ghost, lines, questions and movies. `src/game/rooms.ts` lists them in order.
- **The movies are Euphoria's own story lessons in costume.** `src/ui/movie.ts` plays them on Euphoria's story engine. `src/game/halloween.ts` turns summer into autumn and adds bats, jack-o'-lanterns, gravestones, cobwebs and fog.
- **Every lesson word is Euphoria's.** Questions, options and explanations are read straight from the lesson content (`src/game/lesson.ts`). Only the haunted framing is new writing.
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

Everything not listed above, including the haunted palette, the 3D rooms, every ghost and haunted sprite, the movie player and the Halloween costume for the story scenes, the encounter, the room-to-room flow and saving, the shaped 3D props, the synthesised sound, the art generators, and the Kiro steering docs in `.kiro/`.

## How it was built

The starting setup (the engine import, the lesson export, this README and the first steering docs) was prepared with Claude Code on November 27, 2026. Rooms 1 to 5 (the Foyer, the Cellar, the Clock Tower, the Portrait Gallery and the Kitchen), the multi-room flow and the art fixer pass were also built with Claude Code that day.

On November 28, 2026, Kiro was brought in. Kiro CLI 3.7.0 ran headless, and Claude Code drove it: it wrote each prompt, reviewed every spec before approving it, and checked the results. Kiro built these, and each is in its own commit:

- **Agent hooks** in `.kiro/hooks/`: a typecheck, a lesson-text check and the 500-line limit on every source file Kiro saves with its file tools, plus all of those and the property tests whenever Kiro finishes a turn, which also catches files it changed through the shell.
- **The `property-tests` spec** in `.kiro/specs/property-tests/`: requirements, design and tasks, then 19 property tests with Vitest and fast-check. Its Findings list the bugs the properties found and how they were fixed.
- **The `mansion-map` spec** in `.kiro/specs/mansion-map/`: a Quick Spec, then `mapState()` and 7 more property tests. Kiro's free credits ran out at the end of that build, so the map's drawing and browser checks were finished in review; its `tasks.md` says who did each task.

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
