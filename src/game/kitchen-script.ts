import story from "../../content/euphoria/if5-story.json";
import { cookCalm, cookFreed, cookRestless } from "../art/cook";
import { buildKitchen } from "./kitchen";
import { battleQuestion } from "./lesson";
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
  questions: [
    battleQuestion(5, "microCheck", 0, {
      prompt: "You own 30 tech stocks. A new rule sends the whole tech sector down 30%. How much do you lose?",
      options: ["Almost nothing. You own 30 stocks.", "About 30%. They are all in one sector.", "About 15%. Thirty stocks give some cover.", "You gain, because bad news is a chance to buy"],
      why: "Thirty stocks in one sector is still one basket. Real diversification spreads across sectors like health care, energy and finance.",
    }),
    battleQuestion(5, "quiz", 0, {
      prompt: "From 2000 to 2009, U.S. stocks returned about 0%. What happened to a mix of U.S. stocks, world stocks and bonds?",
      options: ["It also made about 0%", "It still made money, thanks to world stocks and bonds", "It did worse than U.S. stocks alone", "Everything lost money, bonds too"],
      why: "International stocks and bonds both gained over that decade, so the mix still grew. Different regions have their bad years at different times.",
    }),
    battleQuestion(5, "quiz", 1, {
      prompt: "A coworker at a tech firm has 70% of her 401(k) in company stock, 20% in a tech fund, 10% in cash. The big problem?",
      options: ["None. She knows her company best.", "90% of her savings rides on one sector", "Too little cash", "She should pick her own tech stocks"],
      why: "If her company struggles, she could lose her job and her savings at the same time. That is how Enron's workers lost their retirement.",
    }),
  ],
};
