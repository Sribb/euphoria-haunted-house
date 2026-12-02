import story from "../../content/euphoria/if5-story.json";
import { cookCalm, cookFreed, cookRestless } from "../art/cook";
import { buildKitchen } from "./kitchen";
import { choiceQuestion } from "./lesson";
import { orderGame, sortGame } from "./minigames";
import { movieKit } from "./movies";
import type { RoomScript } from "./room";

/**
 * Room 5, The Kitchen: Investing Fundamentals lesson 5, Diversification. The ghost is the Cook, who
 * carried every egg he owned in one basket. Lesson text is Euphoria's own; only the haunted framing is new.
 *   basket = the story "All in one piece" (everything in one company)
 *   jars   = a game: the lesson's true-or-false statements, sorted into two cauldrons
 *   recipe = a game: the lesson's portfolios, least spread out to most
 */
const kit = movieKit(story);
const NAME = "The Cook";

export const KITCHEN: RoomScript = {
  num: 5,
  key: "kitchen",
  name: "The Kitchen",
  build: buildKitchen,
  movies: {
    basket: kit.make("basket", 1, "A memory in the basket", kit.storyTitle, "Everything in one place", kit.storyBeats(), { sprite: cookCalm, beat: 2, x: 4, y: -8 }),
  },
  games: {
    jars: sortGame(5, ["Owning 30 tech stocks", "Diversification is called", "International stocks"], { kicker: "The pantry shelves", title: "True or false?" }),
    recipe: orderGame(5, [1, 2, 3, 5], ["Least spread out", "Most spread out"], { kicker: "The Cook's last recipe", title: "Spread it out" }),
  },
  clueLabels: { basket: "Look in the basket", jars: "Count the jars on the shelf", recipe: "Read the Cook's recipe book" },
  ghost: { name: NAME, restless: cookRestless, calm: cookCalm, freed: cookFreed, light: "#FF9A3C" },
  lines: {
    tooSoon: [
      { speaker: NAME, text: "Out of my kitchen! I am counting my eggs. All of them. In here." },
      { text: "The kitchen is too dark to cook in. Find the three things the Cook left, and light the candles." },
    ],
    intro: [{ speaker: NAME, text: "You looked in my basket. You counted my jars. Now tell me where my recipe went wrong." }],
    freed: [
      { speaker: NAME, text: "Every egg I owned, in one basket. One slip on the stairs, and I had nothing." },
      { speaker: NAME, text: "Spread them out, little one. Many baskets. Go on, the way out is open." },
    ],
    right: ["Delicious. Correct.", "Yes, chef.", "Perfectly done."],
    wrong: ["Burnt! No.", "Wrong. Taste it again.", "No, no, no."],
  },
  attacks: ["One Basket", "Egg Drop", "Boiling Pot"],
  questions: [choiceQuestion(5, "microCheck"), choiceQuestion(5, "quiz"), choiceQuestion(5, "quiz", 1)],
};
