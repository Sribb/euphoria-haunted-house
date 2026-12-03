import story from "../../content/euphoria/if4-story.json";
import { duchessCalm, duchessFreed, duchessRestless } from "../art/duchess";
import { buildGallery } from "./gallery";
import { battleQuestion } from "./lesson";
import { orderGame, sortGame } from "./minigames";
import { movieKit } from "./movies";
import type { RoomScript } from "./room";

/**
 * Room 4, The Portrait Gallery: Investing Fundamentals lesson 4, Stocks vs. Bonds. The ghost is the
 * Duchess, who lent to one company and owned a piece of another and never learned which gets paid first.
 * Lesson text is Euphoria's own; only the haunted framing is new.
 *   case      = the story "Moon Tees needs a printer" (a loan and a piece)
 *   portraits = a game: the lesson's true-or-false statements, sorted into two cauldrons
 *   lectern   = a game: the lesson's investments, lowest average return to highest
 */
const kit = movieKit(story);
const NAME = "The Duchess";

export const GALLERY: RoomScript = {
  num: 4,
  key: "gallery",
  name: "The Portrait Gallery",
  build: buildGallery,
  movies: {
    case: kit.make("case", 1, "A memory in the glass", kit.storyTitle, "Two ways to raise money", kit.storyBeats(), { sprite: duchessCalm, beat: 1, x: 49, y: 14 }),
  },
  games: {
    portraits: sortGame(4, ["Stocks represent ownership", "Bond prices rise", "You should never own bonds"], { kicker: "The portraits whisper", title: "True or false?" }),
    lectern: orderGame(4, [0, 1, 2, 4], ["Lowest return", "Highest return"], { kicker: "The last auction", title: "Rank the lots" }),
  },
  clueLabels: { case: "Look in the display case", portraits: "Look at the two portraits", lectern: "Read the auction notice" },
  ghost: { name: NAME, restless: duchessRestless, calm: duchessCalm, freed: duchessFreed, light: "#E0559F" },
  lines: {
    tooSoon: [
      { speaker: NAME, text: "You may look, child. You may not touch. And you may not pass." },
      { text: "The gallery is too dark to see its paintings. Find the three things the Duchess left, and light the candles." },
    ],
    intro: [{ speaker: NAME, text: "You have studied my collection. Prove you can tell a lender from an owner." }],
    freed: [
      { speaker: NAME, text: "I lent to one and owned a piece of the other. When they failed, I learned who is paid first. Too late." },
      { speaker: NAME, text: "Now you know before you need to. Go on. The last door is open." },
    ],
    right: ["Exquisite.", "Quite right.", "You have an eye for it."],
    wrong: ["How vulgar. No.", "Wrong, darling.", "No. Look again."],
  },
  attacks: ["Auction Hammer", "Cold Shoulder"],
  questions: [
    battleQuestion(4, "microCheck", 0, {
      prompt: "Your bond pays 5% on $1,000. Then the company's stock triples. What happens to your bond?",
      options: ["It triples too", "Nothing. It still pays $50 a year, then $1,000.", "You get a share of stock for each bond", "It turns into stock"],
      why: "A bond is a loan with a fixed return. The stockholders get the upside. You get $50 a year and your $1,000 back.",
    }),
    battleQuestion(4, "quiz", 0, {
      prompt: "In 2008, stocks fell 38.5% and Treasury bonds gained 25.9%. What happened to a 60% stock, 40% bond mix?",
      options: ["Lost about 38%, the same as stocks", "Lost about 13%. The bonds softened the blow.", "Broke even", "Made money"],
      why: "60% of a 38.5% loss plus 40% of a 25.9% gain is a loss of about 13%. The bonds cut the damage to about a third.",
    }),
  ],
};
