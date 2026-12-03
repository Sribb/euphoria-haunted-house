import story from "../../content/euphoria/if2-story.json";
import { gamblerCalm, gamblerFreed, gamblerRestless } from "../art/gambler";
import { buildCellar } from "./cellar";
import { battleQuestion } from "./lesson";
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
  questions: [
    battleQuestion(2, "microCheck", 0, {
      prompt: "In a crash, one tech stock falls 75%. An index fund falls 30%. Why the gap?",
      options: ["Luck. The stock could just as well have won.", "One stock is all one risk. The fund spreads it out.", "Tech stocks always lose.", "Index funds can never lose money."],
      why: "One company can sink you. An index fund spreads your money over hundreds of companies, so no single failure is a disaster.",
    }),
    battleQuestion(2, "quiz", 0, {
      prompt: "In 2008, a 90% stock portfolio fell 45%. A 40% stock portfolio fell 20%. Who had more ten years later?",
      options: ["The 40% one. Losing less left more to grow.", "The 90% one. Stocks recovered and kept climbing.", "Both ended up the same.", "Neither. A 45% drop never comes back."],
      why: "Stocks were back above their old high by 2013 and kept climbing. Over ten years, the bigger stock share pulled ahead.",
    }),
  ],
};
