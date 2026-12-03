# Kiroween 2026 submission checklist

Deadline: **Friday, December 4, 2026, 2:00 PM Pacific** (Saturday, December 5, 3:30 AM India time). Devpost lets you save drafts, so start the submission early.

This list follows the requirements on the Kiroween 2026 overview page. Read the Official Rules page yourself too: it is the final word, and this checklist was written without access to it.

## Must have, or the entry does not count

- [x] **The project uses Kiro.** Kiro CLI 3.7.0 (signed in with Google, Free tier) built the hooks, the `property-tests` spec, the `mansion-map` spec and (on December 2) the `boss-battle` spec, driven headless by Claude Code. Each piece is its own commit.
- [x] **Public GitHub repo** (not GitLab or Bitbucket): https://github.com/Sribb/euphoria-haunted-house
- [x] **Open source license file, visible in the repo's About section.** MIT, detected by GitHub.
- [x] **`/.kiro` directory at the repo root, not in `.gitignore`.** Steering, 4 hooks and 3 specs are committed.
- [x] **All source, assets and instructions needed to run it.** `npm install`, then `npm run dev`.
- [x] **URL to the working app.** https://euphoria-haunted-house.vercel.app, no login needed.
- [ ] **Text description** of features and functionality. Ready to paste from `docs/devpost.md`.
- [ ] **Demo video.** The new 2:25 cut is made: `~/Organized/Projects/euphoria-haunted-video/euphoria-haunted-house-demo.mp4` (it opens on the 3D house and shows the clue games and a boss battle; the old cut is kept as `-v1.mp4`). You only need to upload it to YouTube as Public; title and description are in `docs/demo-video-script.md`, plus an optional voiceover. Until then, the same file is attached to the GitHub release (https://github.com/Sribb/euphoria-haunted-house/releases/tag/v1.0.0), which the README links to.
- [ ] **Write-up on how Kiro was used.** Written from what actually happened, in `docs/devpost.md`. Read it once and make the wording yours.
- [ ] **Category selected:** Costume Contest.
- [ ] **The repo's social preview** (the picture shown when the GitHub link is shared). GitHub only takes it by hand: Settings, General, Social preview, then upload `docs/media/social-preview.png`.

## Rules to keep in mind

- **New projects only.** The project must be built during the submission period (October 30 to December 4, 2026). This repo started on November 27, 2026. It reuses older Euphoria code and content, and the README says exactly what. Check the Official Rules on pre-existing code, and ask in the Kiro Discord (#kiroween-hackathon) if it is unclear.
  Ready to paste in the Kiro Discord, #kiroween-hackathon: *"Hi! Our entry is a new game built during the submission period, but it reuses lesson content and a pixel-art engine from our existing app, Euphoria, and the README lists exactly what was reused. Is that allowed under the new-projects rule, as long as it is disclosed?"*
- **No third-party trademarks or copyrighted music in the video.** The game's sound is synthesised, so the game audio is safe. Euphoria's own name and brand are yours to use.
- **Teams** can have up to three members. Everyone must be above the age of majority where they live, and some countries are excluded. Check the rules for your case.
- **One prize type.** A project can win one Overall or one Category prize, plus any number of bonus prizes.

## Judging criteria, and where this project stands

| Criterion | What judges ask | Where we stand |
| --- | --- | --- |
| Potential Impact | Real problem, real audience, would someone use it? | Strong: teens who find investing scary, backed by a real app. |
| Technological Implementation | How thoroughly and skilfully was Kiro used? | Good and honest: steering, 4 hooks, a reviewed requirements-first spec with 19 properties that found real bugs, a Quick Spec for the map, and a Quick Spec for the boss battle's rules. Weaker than a team that lived in Kiro from day one, because the game came first. |
| Design | Complete, coherent, polished product? | Strong: five full rooms, a 3D title screen of the house, gilt and bone UI, clue games, boss battles with health bars, dressed cutscenes with ghost cameos, a clue arrow on phones, the mansion map, an end card with a recap, score and a share picture. A walk in through the front door, a step-by-step tutorial in the first room, and battle questions cut to a line or two. Covered by 63 unit and property tests and 77 browser checks. |
| Innovation | Novel concept, unusual tech or resources? | Strong: 3D-as-pixel-art renderer, lessons as ghost stories. |
| Presentation | Does the video show it working end to end and tell the story? | The 2:25 cut opens on an in-engine cinematic of the house, then real gameplay: clue games, a boss battle, every room, the end card and a phone. Upload it. Your own voice on it would make it stronger. |

## Bonus prizes

- [ ] **Best Startup Project ($10,000).** Confirm you are a founder of Euphoria. Add your LinkedIn profile and https://euphoriainv.com on the form.
- [ ] **Best Student Project ($1,500 per category).** Only if all team members are students. Each needs LinkedIn, student email, year and degree, and school name.
- [ ] **Social Blitz.** Post on any social platform during the submission period. The post must **start** with `#KiroweenHackathon26` and share your favourite thing about Kiro and how it changed how you build. Add the link. Draft in `docs/writeups/social-post.md`.
- [ ] **Bonus Blog.** Publish a public blog post about Kiro and the project on a third-party platform during the submission period, and say it was written for the Kiroween 2026 hackathon. Add the link. Draft in `docs/writeups/blog-post.md`.
- [x] **Best Demo.** Every eligible entry is considered.
- Ghost of Kiroween Past and Best Kiro Crew App apply only if you registered for Kiroween 2025, or built a Kiro Crew app.

## Optional: a Kiro MCP playtest (about 20 credits)

Kiro's credits renewed on December 1; the boss-battle spec used 5.4 of them. One more run would add MCP to the story. Claude Code's safety check would not hand Kiro full tool trust (`--trust-all-tools`) on its own, so run this yourself if you want it, from the repo:

1. **MCP playtest.** `kiro-cli chat --v3 --no-interactive --trust-workspace --trust-all-tools "Add the Playwright MCP server to .kiro/settings/mcp.json (npx -y @playwright/mcp@0.0.85 --browser chrome --headless --isolated). Start npm run dev in the background, open http://localhost:5173 and play the Foyer as a first-time player: read the title and intro, find one clue, watch its movie, and open the map with M. Report in docs/kiro-playtest.md anything confusing, slow or broken, with what you saw. Do not change any code."`
2. **Fix what it finds with a Bugfix Spec**, in spec mode, if the playtest found something real. Commit each step.
3. **Write it up** as a new paragraph in "How Kiro was used" in `docs/devpost.md`, the same day.

Claude Code already ran its own first-time playtest on December 2 (desktop, upright phone, sideways phone) and a pass through all five rooms, and fixed the six small-screen problems they found, so a Kiro playtest would be a second pair of eyes, not the first.

Credits: November used about 48 of 50 (hooks 2.3, the property-tests spec 28.9, the mansion-map spec 16.8). December so far: 5.4 (the boss-battle spec). Resuming a long Kiro session costs much more than starting a fresh one, so start fresh.

## The last day

1. Deploy the final build (`vercel deploy --prod`) and play it through once on the live URL, on a laptop and on a phone.
2. Push the final commit. Open the GitHub page and check the license shows in About and `.kiro` is there.
3. Upload the video to YouTube as Public (not Unlisted). Watch it once from a logged-out browser.
4. Paste the description and the Kiro write-up into Devpost. Check every link opens.
5. Submit with time to spare. Devpost gets slow near a deadline.
