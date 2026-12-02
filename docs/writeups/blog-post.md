# Blog post draft (Bonus Blog Prize)

Rules for this prize: publish on a third-party blog platform (dev.to, Medium, Hashnode) during the submission period, make it public, write about **Kiro and the project**, and say it was written for the Kiroween 2026 hackathon. Then add the link to the Devpost submission.

Everything below is written from what really happened, and every claim can be checked in the repo. Read it once and change any wording that does not sound like you. The one line that has to be your own opinion is marked **YOUR CALL**.

---

## We turned our investing lessons into a haunted house

*Written for the Kiroween 2026 hackathon.*

We run Euphoria, an app that teaches teenagers to invest. The most common thing we hear is not "this is boring". It is "this is scary". The words are scary, the charts are scary, and losing money is scary.

So for Kiroween we took that literally and built a haunted house.

**Play it:** https://euphoria-haunted-house.vercel.app
**Code:** https://github.com/Sribb/euphoria-haunted-house

### The idea: every ghost got money wrong

You walk through a dark mansion with a lantern. Each room holds one real lesson from our app and one ghost who never understood it.

The first ghost is the Miser. He kept every dollar in a drawer and thought that was safe. In his room you find the drawer, and it plays a short pixel movie: a hundred-dollar bill goes in, a year passes, and the same bill buys nine movie tickets instead of ten. That is inflation, and now it has a face.

His other two clues are quick games made from the same lesson: statements fall toward a True cauldron and a False cauldron and you throw each one before it lands, or you put the lesson's items in order. When all three candles are lit, the Miser fights back in a turn-based boss battle. Each attack is a real question from the lesson. If you get one wrong, it hits your lantern, the room flickers and he explains. If you get them right, his health drains, he is finally free, the room fills with warm light, and the door opens.

The second ghost is the Gambler, who put everything on one stock. His cellar teaches risk and reward.

### Spooky has to do a job

The Costume Contest asks for spooky design that improves the app, and that changed how we designed everything.

- Each room starts dark, and each thing you learn lights a candle. The light is the progress bar.
- The ghost's mood is the feedback: restless, then calm, then glowing, with a health bar that drains as you learn.
- A wrong answer makes the room flicker, and the explanation arrives right then, when you care most.

### A 3D room that looks hand-drawn

The rooms are real 3D, drawn to look like pixel art. We render the scene at a low resolution with toon shading, add outlines, and snap every pixel to one Halloween palette. The camera is tilted to a 3-4-5 angle and snapped to the pixel grid, so every texture lands one texel to one screen pixel and nothing shimmers when you walk.

The moonlight is a real light behind the back wall, shining through real window openings. That is why the beams on the floor are arched like the windows.

Three bugs taught us the most:

1. **Our first room was almost black.** three.js divides ambient and directional light by pi, so every value needed to be about three times bigger than it looked.
2. **A chandelier looked like junk on the rug.** From a top-down camera, anything hanging in the middle of a room lands on the floor on screen.
3. **Bright gold turned mint green.** The palette snap picks the nearest colour, and for over-lit gold that was a green. Nothing in the house is green, so we took the greens out of the palette.

### What Kiro did for us

We built the game first, with Claude Code, in a couple of days. Then we brought in Kiro for the parts that needed rigour, and we did something a little unusual: we drove Kiro CLI headless from another AI agent. Claude Code wrote each prompt, read every spec before approving it, and checked every result. Kiro did the building. That setup taught us a lot about what Kiro's structure is for.

**Steering.** Our `.kiro/steering/` docs hold the rules we learned the hard way: light in three.js is divided by pi, the camera sits at a 3-4-5 angle, and every pixel snaps to one palette. Before Kiro built anything, we asked which rule mattered most. It picked the palette, because breaking it never throws an error, it just looks wrong. It kept every file under our 500-line limit and, as the steering asks, noted its one change to a reused file in that file's header and the README.

**A spec that found real bugs.** We asked Kiro for property-based tests of the game's rules, in spec mode. It wrote requirements in EARS form, a design with numbered correctness properties, and nine tasks. Reading `requirements.md` before any code existed is where we added the two cases that mattered: "a save can be any JSON value" and "a colour swap can be any string". We also caught a design that would have tested a copy of the encounter queue instead of the real one, and asked Kiro to run every property against today's code before fixing anything.

Then fast-check did its job. A save with the room stored as text, `"1"`, loaded the Cellar, and the next-room math gave `"11"`, so the game would have jumped to the end card with three rooms never played. A save with `"freed": "yes"` opened the door without a single question. And the helper that makes our ghosts' glow frames could blank a pixel or fill in a see-through one. All three are fixed, and the spec's 19 properties now run on every build.

**Hooks, and the gap we found.** Kiro wrote hooks that run the typecheck, a lesson-text check and our line limit every time it saves a file. Then we noticed that when Kiro edited code through shell commands, file-save hooks never saw it. So Kiro added a fourth hook that runs every check when it finishes a turn and sends it back to fix a failure, at most twice. Hooks are only as good as their trigger.

**A Quick Spec for the map.** The mansion map started as a Kiro Quick Spec: requirements, design and tasks in one pass. Kiro wrote the state logic and seven properties for it (rooms before yours are freed, rooms after are locked, the next step names the right room). Its free credits ran out at the end of that build, so the drawing was finished in review, and the spec's `tasks.md` says which task each of us did.

**What surprised us.** The review gates were worth more than the generation. And Kiro's reports needed checking: once it said a task was ticked when its edit had silently failed. A spec makes that easy to catch, because the claim and the file sit side by side.

**YOUR CALL:** one sentence on your favourite part, in your own words. A true option: "My favourite thing about Kiro is the pause between requirements and code. That is where both of our real bugs were found."

### What is next

More rooms for the next unit of lessons, and a teacher mode so a class can play together. After that, we want to bring the best of it back into Euphoria.

If investing ever felt scary to you, come free a ghost.
