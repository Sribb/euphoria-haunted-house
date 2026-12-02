import story from "../../content/euphoria/if2-story.json";
import { gamblerCalm, gamblerFreed, gamblerRestless } from "../art/gambler";
import { buildCellar } from "./cellar";
import { choiceQuestion } from "./lesson";
import { orderGame, sortGame } from "./minigames";
import { movieKit } from "./movies";
import type { RoomScript } from "./room";

/**
 * Room 2, The Cellar: Investing Fundamentals lesson 2, Risk vs. Reward. The ghost is the Gambler, who
 * put everything on one bet. Lesson text is Euphoria's own; only the haunted framing is new.
 *   crate   = the story "Ups and downs" (Sunny Juice swings; a drawdown)
 *   barrels = a game: the lesson's investments, lowest risk to highest
 *   tallies = a game: the lesson's true-or-false statements, sorted into two cauldrons
 */
const kit = movieKit(story);
const NAME = "The Gambler";

export const CELLAR: RoomScript = {
  num: 2,
  key: "cellar",
  name: "The Cellar",
  build: buildCellar,
  movies: {
    crate: kit.make("crate", 1, "A memory in the crate", kit.storyTitle, "What can grow more can also drop more", kit.storyBeats(), { sprite: gamblerCalm, beat: 1, x: 5, y: -3 }),
  },
  games: {
    barrels: orderGame(2, [0, 1, 2, 5], ["Lowest risk", "Highest risk"], { kicker: "The barrels are marked", title: "Safest to wildest" }),
    tallies: sortGame(2, ["The S&P 500 has lost", "Cash in a savings account", "A 25-year-old"], { kicker: "Someone kept count", title: "True or false?" }),
  },
  clueLabels: { crate: "Open the juice crate", barrels: "Read the barrels", tallies: "Look at the tally marks" },
  ghost: { name: NAME, restless: gamblerRestless, calm: gamblerCalm, freed: gamblerFreed, light: "#E8661C" },
  lines: {
    tooSoon: [
      { speaker: NAME, text: "Care for a wager, kid? No? Then get out of my cellar." },
      { text: "It is too dark to see what the Gambler is hiding. Find the three clues down here and light the candles." },
    ],
    intro: [{ speaker: NAME, text: "You've been counting my marks. Fine. Let's play. Win, and the door is yours." }],
    freed: [
      { speaker: NAME, text: "I bet it all on one stock. One bad year, and it was gone." },
      { speaker: NAME, text: "Spread it out and give it time. That's the real trick. Go on, the door's open." },
    ],
    right: ["Ha. Good call.", "Lucky... or smart.", "The house loses this one."],
    wrong: ["Bust!", "Bad bet.", "The house wins."],
  },
  attacks: ["Double or Nothing", "All In"],
  questions: [choiceQuestion(2, "microCheck"), choiceQuestion(2, "quiz")],
};
