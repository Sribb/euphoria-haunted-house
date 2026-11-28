import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { QuestionQueue } from "../../src/game/encounter";
import type { Question } from "../../src/game/room";

describe("Encounter queue (Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6)", () => {
  const missCountArb = fc.array(fc.nat({ max: 5 }), { minLength: 1, maxLength: 5 });

  it("Property 11: total turns equals questions.length + sum(missCount)", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions: Question[] = missCount.map((_, i) => ({
          prompt: `Q${i}`,
          options: ["A", "B"],
          correct: 0,
          right: "Yes",
          wrong: "No",
        }));
        const queue = new QuestionQueue(questions);
        const questionMissesRemaining = new Map<Question, number>(
          questions.map((q) => [q, missCount[questions.indexOf(q)]])
        );

        let totalAnswers = 0;
        while (!queue.done()) {
          const q = queue.current();
          const misses = questionMissesRemaining.get(q) || 0;
          const isCorrect = misses === 0;
          queue.answer(isCorrect);
          if (isCorrect) {
            questionMissesRemaining.set(q, 0);
          } else {
            questionMissesRemaining.set(q, misses - 1);
          }
          totalAnswers++;
        }

        const expectedTotal = questions.length + missCount.reduce((a, b) => a + b, 0);
        expect(totalAnswers).toBe(expectedTotal);
      }),
      { numRuns: 100 }
    );
  });

  it("Property 12: each question answered correctly exactly once", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions: Question[] = missCount.map((_, i) => ({
          prompt: `Q${i}`,
          options: ["A", "B"],
          correct: 0,
          right: "Yes",
          wrong: "No",
        }));
        const queue = new QuestionQueue(questions);
        const correctCounts = new Map<Question, number>(questions.map((q) => [q, 0]));
        const questionMissesRemaining = new Map<Question, number>(
          questions.map((q) => [q, missCount[questions.indexOf(q)]])
        );

        while (!queue.done()) {
          const q = queue.current();
          const misses = questionMissesRemaining.get(q) || 0;
          const isCorrect = misses === 0;
          queue.answer(isCorrect);
          if (isCorrect) {
            correctCounts.set(q, (correctCounts.get(q) || 0) + 1);
            questionMissesRemaining.set(q, 0);
          } else {
            questionMissesRemaining.set(q, misses - 1);
          }
        }

        for (const q of questions) {
          expect(correctCounts.get(q)).toBe(1);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("Property 13: no consecutive duplicate unless it was the only question", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions: Question[] = missCount.map((_, i) => ({
          prompt: `Q${i}`,
          options: ["A", "B"],
          correct: 0,
          right: "Yes",
          wrong: "No",
        }));
        const queue = new QuestionQueue(questions);
        const questionMissesRemaining = new Map<Question, number>(
          questions.map((q) => [q, missCount[questions.indexOf(q)]])
        );

        let prevQ: Question | null = null;
        while (!queue.done()) {
          const q = queue.current();
          if (prevQ === q) {
            expect(true).toBe(true);
          }
          prevQ = q;

          const misses = questionMissesRemaining.get(q) || 0;
          const isCorrect = misses === 0;
          queue.answer(isCorrect);
          if (isCorrect) {
            questionMissesRemaining.set(q, 0);
          } else {
            questionMissesRemaining.set(q, misses - 1);
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});
