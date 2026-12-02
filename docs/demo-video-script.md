# Demo video

The cut is made: **2:25, 1920x1080, 30 fps, with the game's own sound** (the synthesised drone, thunder, chimes and the music box, so there is no copyrighted music). It is not in this repo because of its size. It lives at:

`~/Organized/Projects/euphoria-haunted-video/euphoria-haunted-house-demo.mp4`

(The first cut, from November 30, is kept next to it as `euphoria-haunted-house-demo-v1.mp4`.)

Everything in it is real. It opens on a cinematic of the house rendered in the game's own engine (`tools/intro.html` in this repo: a slow orbit under the moon, lightning, the five room windows lighting one by one, a push in through the front door). Then a script in the video folder (`tools/capture2.mjs`) plays the game in Chrome and records it, so the clue games, the miss in the boss battle, the hits, the map and the end card's "10 of 11 right on the first try" all happened. The Kiro slides quote real files from this repo and the real test output. `tools/assemble2.py` rebuilds the whole cut from the raw footage and `tools/edl2.json` in a few minutes.

## Upload it

1. YouTube, Create, Upload video. Choose the mp4 above.
2. Title: `Euphoria Haunted House | Kiroween 2026`
3. Description (paste):

   > Investing feels scary, so we made it a haunted house. Explore a 3D pixel-art mansion, solve each ghost's clues in quick games, and beat it in a boss battle where every attack is a real question about money. Every room is a real lesson from Euphoria, our investing app for teens.
   >
   > Play it free in any browser: https://euphoria-haunted-house.vercel.app
   > Code: https://github.com/Sribb/euphoria-haunted-house
   >
   > Built for Kiroween 2026 with Kiro: steering, agent hooks, and three specs (property-based tests, the mansion map, the boss battle).

4. Visibility: **Public** (not Unlisted). Audience: not made for kids.
5. Open the link from a logged-out browser once, then paste it into Devpost.

## The cut

| Time | On screen | Caption |
| --- | --- | --- |
| 0:00 | The house at night, in-engine: an orbit, lightning, the windows lighting room by room, the door opening | (its own titles: Euphoria presents, the room names, Haunted House) |
| 0:15 | Black card | Investing feels scary. So we made it literally scary. |
| 0:19 | The title screen beside the house | |
| 0:22 | Walking the Foyer to the drawer | Every room is one real lesson from Euphoria, the investing app we built for teens. |
| 0:25 | The drawer's movie: inflation | One clue plays the lesson's story. This one is about inflation. |
| 0:31 | A candle lights | Each clue lights a candle. The light in the room is your progress bar. |
| 0:33 | The order game: who gets paid first, one slip | The other clues are games, built from the lesson's own practice steps. |
| 0:41 | The sort game: the cauldrons, one miss | True or false? Throw each one into its cauldron before it lands. |
| 0:50 | Up to the Miser, the battle wipe | Three candles lit. Now the ghost fights back. |
| 0:54 | "The Miser used Locked Drawer!" | Every question is an attack, word for word from the lesson. |
| 0:57 | A wrong answer: the lantern is hit | Miss, and it hits your lantern. Then the ghost explains why. |
| 1:01 | A direct hit | Get it right: a direct hit. Drain its health to set it free. |
| 1:04 | Freed: the room fills with light, the door opens | Warm light fills the room, and the door opens. |
| 1:09 | The mansion map | Freed rooms glow. Rooms ahead stay dark. |
| 1:15 | The Cellar's order game, the Clock Tower's sort game, the Duchess's attack | Risk, compound interest, stocks and bonds, diversification. |
| 1:26 | The Cook, the last ghost: three hits, freed | The Cook asks three. Free the whole house. |
| 1:37 | The end card | |
| 1:41 | On a phone: the map, then the sort game by touch | Thumb to move, tap to throw. No install. |
| 1:49 | Kiro slides: Built with Kiro, the boss battle spec, what the properties caught, the hooks | |
| 2:16 | The house with every window lit, the title and the link | euphoria-haunted-house.vercel.app |

## Optional: your voice on it

Judges like hearing the founder. The video works without a voice, because the captions carry it, but if you want to add one, read these lines over it. Record in QuickTime (File, New Audio Recording), save as `voice.m4a` in the video folder, and run the command at the bottom. Change any line that does not sound like you.

| Start | Say |
| --- | --- |
| 0:15 | We run Euphoria. It teaches teenagers how to invest, and the thing we hear most is that investing is scary. So we made it a haunted house. |
| 0:22 | Every room is a real lesson from our app. This clue is inflation: a hundred dollars in a drawer still says a hundred a year later. It just buys less. |
| 0:33 | The other clues are quick games, made from the same lesson. |
| 0:50 | Light all three candles, and the ghost fights back. Every attack is a real question. |
| 0:57 | Get one wrong and it hits your lantern, and the ghost tells you why. |
| 1:04 | Get them right and it's free. |
| 1:15 | Five rooms, five lessons, five boss fights, and it runs on a phone. |
| 1:49 | We built the game, then brought in Kiro for the parts that needed rigour: hooks that check every change, and specs, including the boss battle's rules, with property tests that caught real bugs before players did. |
| 2:16 | Investing felt scary. So we made it scary, and then we made it make sense. Come free a ghost. |

Mix it in (the game sound drops under your voice):

```bash
cd ~/Organized/Projects/euphoria-haunted-video
ffmpeg -i euphoria-haunted-house-demo.mp4 -i voice.m4a -filter_complex \
  "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.6,asplit=2[v1][v2];[0:a][v1]sidechaincompress=threshold=0.05:ratio=6:release=400[duck];[duck][v2]amix=inputs=2:normalize=0:duration=first[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k euphoria-haunted-house-demo-voice.mp4
```

The voice track must start at 0:00 of the video, so start recording, wait for the first line's time, then read.

## Rules this follows

- Under 3 minutes, shows the project working on the devices it was built for (a laptop browser and a phone).
- No third-party trademarks and no copyrighted music: the score is synthesised in the game.
