import data from "../../content/euphoria/investing-fundamentals-1-5.json";
import type { Question } from "./room";

/**
 * Reads Euphoria's lesson content (Investing Fundamentals 1 to 5) for the rooms. choiceQuestion() keeps a
 * question exactly as the lesson words it; battleQuestion() is the same question in fewer words.
 */

type Step = Record<string, unknown> & { type: string };
const lessons = (data as { lessons: { title: string; steps: Step[] }[] }).lessons;

/** Lesson `n` (1-based). */
export const lesson = (n: number) => lessons[n - 1];

/** The `nth` step of a type in lesson `n`. */
export const stepOf = <T extends Step>(n: number, type: string, nth = 0) => lesson(n).steps.filter((s) => s.type === type)[nth] as T;

type Choice = Step & { question: string; options: string[]; correct: number; explanation?: string; explanationCorrect?: string; explanationWrong?: string };

/** A microCheck or quiz as an encounter question. */
export const choiceQuestion = (n: number, type: "microCheck" | "quiz", nth = 0): Question => {
  const s = stepOf<Choice>(n, type, nth);
  return {
    prompt: s.question,
    options: s.options,
    correct: s.correct,
    right: s.explanationCorrect ?? s.explanation ?? "",
    wrong: s.explanationWrong ?? s.explanation ?? "",
  };
};

/** The longest a battle line may be, so a question reads at a glance on a phone held sideways. */
export const BATTLE_LIMITS = { prompt: 120, option: 60, why: 170 } as const;

/**
 * A microCheck or quiz cut down for a boss battle: the room's own shorter wording, next to the room's code as
 * the steering asks, over the lesson's step. The options keep the lesson's order and count, and the correct
 * answer is always the lesson's. `why` is shown after either answer.
 */
export const battleQuestion = (n: number, type: "microCheck" | "quiz", nth: number, short: { prompt: string; options: string[]; why: string }): Question => {
  const s = stepOf<Choice>(n, type, nth);
  const where = `lesson ${n} ${type}[${nth}]`;
  if (!s) throw new Error(`${where} does not exist`);
  if (short.options.length !== s.options.length) throw new Error(`${where} has ${s.options.length} options, the short version has ${short.options.length}`);
  const long = [short.prompt.length > BATTLE_LIMITS.prompt, short.options.some((o) => o.length > BATTLE_LIMITS.option), short.why.length > BATTLE_LIMITS.why];
  if (long.some(Boolean)) throw new Error(`${where}: the short version is over the battle length limits`);
  return { prompt: short.prompt, options: short.options, correct: s.correct, right: short.why, wrong: short.why };
};

/** One statement from a lesson's true-or-false set, explained with a takeaway card from the same lesson. */
export const trueFalseQuestion = (n: number, startsWith: string, why: string): Question => {
  const set = stepOf<Step & { statements: { s: string; a: boolean }[] }>(n, "trueFalse");
  const st = set.statements.find((x) => x.s.startsWith(startsWith));
  if (!st) throw new Error(`lesson ${n} has no true-or-false statement starting "${startsWith}"`);
  return { prompt: `True or false: ${st.s}`, options: ["True", "False"], correct: st.a ? 0 : 1, right: why, wrong: why };
};

/** A lesson's takeaway cards. */
export const takeaways = (n: number) => stepOf<Step & { cards: { takeaway: string; detail: string }[] }>(n, "summaryCards").cards;
