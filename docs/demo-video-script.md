# Demo video

The cut is made: **2:35, 1920x1080, 30 fps, with the game's own sound** (the synthesised drone, footsteps and the music box, so there is no copyrighted music). It is not in this repo because of its size. It lives at:

`~/Organized/Projects/euphoria-haunted-video/euphoria-haunted-house-demo.mp4`

Everything in it is real: a script in that folder (`tools/capture.mjs`) plays the house in Chrome and records it, so the gameplay, the one wrong answer, the movie, the map and the end card's "14 of 15 right on the first try" all happened. The Kiro slides quote real files from this repo and the real test output. `tools/assemble.py` rebuilds the whole cut from the raw footage in about two minutes.

## Upload it

1. YouTube, Create, Upload video. Choose the mp4 above.
2. Title: `Euphoria Haunted House | Kiroween 2026`
3. Description (paste):

   > Investing feels scary, so we made it a haunted house. Explore a pixel-art mansion, watch each ghost's memories, and free it by answering what it never understood about money. Every room is a real lesson from Euphoria, our investing app for teens.
   >
   > Play it free in any browser: https://euphoria-haunted-house.vercel.app
   > Code: https://github.com/Sribb/euphoria-haunted-house
   >
   > Built for Kiroween 2026 with Kiro: steering, agent hooks, a property-based testing spec and a mansion-map spec.

4. Visibility: **Public** (not Unlisted). Audience: not made for kids.
5. Open the link from a logged-out browser once, then paste it into Devpost.

## The cut

| Time | On screen | Caption |
| --- | --- | --- |
| 0:00 | The title screen | Investing feels scary. So we made it a haunted house. |
| 0:04 | The intro card | Every room is a real lesson from Euphoria, the investing app we built for teens. |
| 0:09 | The dark Foyer, the walk to the first clue | Explore by lantern light. Glowing wisps mark what the ghost left behind. |
| 0:15 | "Maya's birthday money", the movie | Each clue plays a short pixel movie from the lesson. This one is inflation. |
| 0:34 | The candle lights | Get it, and a candle lights. The light in the room is your progress bar. |
| 0:38 | Up to the Miser | Three candles lit. Now face the Miser. |
| 0:40 | The face-off opens, the bond question | He asks real questions, word for word from Euphoria's lesson. |
| 0:48 | A wrong answer: flicker, lunge, explanation | Miss one: the room flickers, he lunges, and he explains what you got wrong. |
| 0:55 | The same question again, answered right | Then the question comes back until you get it right. |
| 1:02 | Freed: the glow, the light, the door | Free him, and warm light fills the room. The door opens. |
| 1:12 | The mansion map | Press M for the map: freed rooms glow, rooms ahead stay dark. |
| 1:16 | Through the door to the Cellar | On to the next room, and the next lesson. |
| 1:23 | The Clock Tower, the Gallery, the Kitchen | Inflation, risk, compound interest, stocks and bonds, diversification. |
| 1:27 | The map with three ghosts at peace | Three ghosts at peace. The map always shows what comes next. |
| 1:31 | On a phone | Thumb joystick, a clue arrow at the edge, the map one tap away. |
| 1:42 | The end card, 14 of 15 | See what each ghost taught you, then keep learning on Euphoria. |
| 1:49 | Kiro, 5 slides (38 s) | Built with Kiro; requirements before code; the bugs the properties caught; the hooks; the mansion map |
| 2:29 | The outro and the link | euphoria-haunted-house.vercel.app |

## Optional: your voice on it

Judges like hearing the founder. The video works without a voice, because the captions carry it, but if you want to add one, read these lines over it. Record in QuickTime (File, New Audio Recording), save as `voice.m4a` in the video folder, and run the command at the bottom. Change any line that does not sound like you.

| Start | Say |
| --- | --- |
| 0:01 | We run Euphoria. It teaches teenagers how to invest. |
| 0:05 | And the thing we hear most is that investing is scary. So for Kiroween, we made it a haunted house. |
| 0:15 | Every room is a real lesson from our app. This clue is inflation: a hundred dollars in a drawer still says a hundred a year later. It just buys less. |
| 0:34 | Learn it, and a candle lights. The light is literally your progress bar. |
| 0:41 | Then you face the ghost. These are real questions from the lesson. |
| 0:48 | Get one wrong and he tells you why, and the question comes back, because the point is that you learn it. |
| 1:02 | Get them all, and he's free. |
| 1:12 | There's a map of the whole house, and it runs on a phone too. |
| 1:49 | We built the game first, then brought in Kiro for the parts that needed rigour: hooks that check every change, and specs, with property tests that caught real bugs before players did. |
| 2:29 | Investing felt scary. So we made it scary, and then we made it make sense. Come free a ghost. |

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
