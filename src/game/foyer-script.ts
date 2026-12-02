import story from "../../content/euphoria/if1-story.json";
import { miserCalm, miserFreed, miserRestless } from "../art/miser";
import { buildFoyer } from "./foyer";
import { choiceQuestion } from "./lesson";
import { orderGame, sortGame } from "./minigames";
import { movieKit } from "./movies";
import type { RoomScript } from "./room";

/**
 * Room 1, The Foyer: Investing Fundamentals lesson 1, Introduction to Investing. The ghost is the Miser,
 * who kept every dollar in a drawer. Lesson text is Euphoria's own; only the haunted framing is new.
 *   drawer    = the story "Maya's birthday money" (inflation), a movie
 *   portraits = a game: who gets paid first if a company runs into trouble (the lesson's drag-to-order step)
 *   clock     = a game: the lesson's true-or-false statements, sorted into two cauldrons
 */
const kit = movieKit(story);

const NAME = "The Miser";

export const FOYER: RoomScript = {
  num: 1,
  key: "foyer",
  name: "The Foyer",
  build: buildFoyer,
  movies: {
    drawer: kit.make("drawer", 1, "A memory in the drawer", kit.storyTitle, "Why the safest place for money is not safe", kit.storyBeats(), { sprite: miserCalm, beat: 2, x: 5, y: 15 }),
  },
  games: {
    portraits: orderGame(1, [0, 1, 2], ["Paid first", "Paid last"], { kicker: "The portraits argue", title: "Who gets paid first?" }),
    clock: sortGame(1, ["Holding cash", "A bond pays", "Most of the growth"], { kicker: "The clock strikes", title: "True or false?" }),
  },
  clueLabels: { drawer: "Open the drawer", portraits: "Look at the portraits", clock: "Look at the clock" },
  ghost: { name: NAME, restless: miserRestless, calm: miserCalm, freed: miserFreed, light: "#D63A3A" },
  lines: {
    tooSoon: [
      { speaker: NAME, text: "Leave my house. You know nothing about money." },
      { text: "The room is too dark. Find the three things the Miser left behind, and light the candles." },
    ],
    intro: [{ speaker: NAME, text: "So. You have been through my things. Answer me true, and I will let you pass." }],
    freed: [
      { speaker: NAME, text: "I hid it all in that drawer. Every dollar. I thought I was keeping it safe." },
      { speaker: NAME, text: "Thank you. I can rest now. The door is yours." },
    ],
    right: ["...Yes.", "Hm. Correct.", "You do know something."],
    wrong: ["WRONG.", "No...", "Again!"],
  },
  attacks: ["Locked Drawer", "Penny Pinch"],
  questions: [choiceQuestion(1, "microCheck"), choiceQuestion(1, "quiz")],
};
