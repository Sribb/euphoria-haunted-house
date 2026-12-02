import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { Battle, PLAYER_MAX_HP } from "../../src/game/battle";
import type { Question } from "../../src/game/room";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeQuestion(id: number): Question {
  return {
    prompt: `Q${id}`,
    options: ["A", "B", "C"],
    correct: 0,
    right: "Correct!",
    wrong: "Incorrect.",
  };
}

function makeQuestions(n: number): Question[] {
  return Array.from({ length: n }, (_, i) => makeQuestion(i));
}

/** missCount[i] = number of wrong answers for question i before the correct one. */
function driveBattle(
  battle: Battle,
  questions: Question[],
  missCount: number[]
): { turns: ReturnType<Battle["answer"]>[]; totalWrong: number } {
  const remaining = new Map<Question, number>(
    questions.map((q, i) => [q, missCount[i]])
  );
  const turns: ReturnType<Battle["answer"]>[] = [];

  while (!battle.over()) {
    const q = battle.current();
    const misses = remaining.get(q) ?? 0;
    const isCorrect = misses === 0;
    const turn = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
    if (!isCorrect) {
      remaining.set(q, misses - 1);
    }
    turns.push(turn);
  }

  const totalWrong = missCount.reduce((a, b) => a + b, 0);
  return { turns, totalWrong };
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/** Array of miss counts for 1–6 questions, up to 4 misses each. */
const missCountArb = fc.array(fc.nat({ max: 4 }), { minLength: 1, maxLength: 6 });

/** Same but requires at least 2 questions and at least 1 wrong answer per question. */
const missCountArb2Plus = fc.array(
  fc.integer({ min: 1, max: 4 }),
  { minLength: 2, maxLength: 6 }
);

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

describe("Battle (Requirements 1, 2, 3, 4, 5)", () => {
  it("Property 1: total turns equals questions.length + sum(missCount)", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions = makeQuestions(missCount.length);
        const battle = new Battle(questions);
        const { turns, totalWrong } = driveBattle(battle, questions, missCount);

        expect(turns.length).toBe(questions.length + totalWrong);
        expect(battle.over()).toBe(true);
      }),
      { numRuns: 200 }
    );
  });

  it("Property 2: ghostHp invariants across all turns", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions = makeQuestions(missCount.length);
        const battle = new Battle(questions);
        const remaining = new Map<Question, number>(
          questions.map((q, i) => [q, missCount[i]])
        );

        let prevGhostHp = battle.ghostHp;

        while (!battle.over()) {
          const q = battle.current();
          const misses = remaining.get(q) ?? 0;
          const isCorrect = misses === 0;
          const turn = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
          if (!isCorrect) remaining.set(q, misses - 1);

          // Always in [0, ghostMax]
          expect(turn.ghostHp).toBeGreaterThanOrEqual(0);
          expect(turn.ghostHp).toBeLessThanOrEqual(battle.ghostMax);

          if (turn.correct) {
            expect(turn.ghostHp).toBe(prevGhostHp - 1);
          } else {
            expect(turn.ghostHp).toBe(prevGhostHp);
          }

          prevGhostHp = turn.ghostHp;
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 3: playerHp invariants across all turns", () => {
    fc.assert(
      fc.property(
        missCountArb,
        fc.integer({ min: 1, max: 5 }),
        (missCount, playerMaxHp) => {
          const questions = makeQuestions(missCount.length);
          const battle = new Battle(questions, playerMaxHp);
          const remaining = new Map<Question, number>(
            questions.map((q, i) => [q, missCount[i]])
          );

          let prevPlayerHp = battle.playerHp;

          while (!battle.over()) {
            const q = battle.current();
            const misses = remaining.get(q) ?? 0;
            const isCorrect = misses === 0;
            const turn = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
            if (!isCorrect) remaining.set(q, misses - 1);

            // Always in [1, playerMax]
            expect(turn.playerHp).toBeGreaterThanOrEqual(1);
            expect(turn.playerHp).toBeLessThanOrEqual(battle.playerMax);

            if (turn.correct) {
              // Correct answer: player HP unchanged
              expect(turn.playerHp).toBe(prevPlayerHp);
              expect(turn.revived).toBe(false);
            } else {
              // Wrong answer: decremented or revived
              if (prevPlayerHp - 1 <= 0) {
                expect(turn.playerHp).toBe(battle.playerMax);
                expect(turn.revived).toBe(true);
              } else {
                expect(turn.playerHp).toBe(prevPlayerHp - 1);
                expect(turn.revived).toBe(false);
              }
            }

            prevPlayerHp = turn.playerHp;
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("Property 4: over() is true exactly when ghostHp is 0, current() and answer() throw after", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions = makeQuestions(missCount.length);
        const battle = new Battle(questions);
        const remaining = new Map<Question, number>(
          questions.map((q, i) => [q, missCount[i]])
        );

        while (!battle.over()) {
          const turn = (() => {
            const q = battle.current();
            const misses = remaining.get(q) ?? 0;
            const isCorrect = misses === 0;
            const t = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
            if (!isCorrect) remaining.set(q, misses - 1);
            return t;
          })();

          // over() iff ghostHp === 0
          expect(battle.over()).toBe(turn.ghostHp === 0);
        }

        // After battle ends: both throw
        expect(() => battle.current()).toThrow();
        expect(() => battle.answer(0)).toThrow();
        expect(battle.over()).toBe(true);
        expect(battle.ghostHp).toBe(0);
      }),
      { numRuns: 200 }
    );
  });

  it("Property 5: firstTry is true exactly once per question", () => {
    fc.assert(
      fc.property(missCountArb, (missCount) => {
        const questions = makeQuestions(missCount.length);
        const battle = new Battle(questions);
        const remaining = new Map<Question, number>(
          questions.map((q, i) => [q, missCount[i]])
        );
        const firstTryCounts = new Map<Question, number>(
          questions.map((q) => [q, 0])
        );

        while (!battle.over()) {
          const q = battle.current();
          const misses = remaining.get(q) ?? 0;
          const isCorrect = misses === 0;
          const turn = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
          if (!isCorrect) remaining.set(q, misses - 1);

          if (turn.firstTry) {
            firstTryCounts.set(turn.question, (firstTryCounts.get(turn.question) ?? 0) + 1);
          }
        }

        for (const q of questions) {
          expect(firstTryCounts.get(q)).toBe(1);
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 6: with 2+ questions left, a wrong answer never brings the same question back immediately", () => {
    fc.assert(
      fc.property(missCountArb2Plus, (missCount) => {
        const questions = makeQuestions(missCount.length);
        const battle = new Battle(questions);
        const remaining = new Map<Question, number>(
          questions.map((q, i) => [q, missCount[i]])
        );

        while (!battle.over()) {
          const q = battle.current();
          const ghostHpBefore = battle.ghostHp;  // number of unanswered questions before this turn
          const misses = remaining.get(q) ?? 0;
          const isCorrect = misses === 0;
          const turn = battle.answer(isCorrect ? q.correct : (q.correct + 1) % q.options.length);
          if (!isCorrect) remaining.set(q, misses - 1);

          // After a wrong answer, if 2+ questions were remaining (ghostHpBefore > 1), the same
          // question must not come back immediately (it goes to the back of the queue).
          if (!turn.correct && !turn.over && ghostHpBefore > 1) {
            expect(battle.current()).not.toBe(q);
          }
        }
      }),
      { numRuns: 200 }
    );
  });

  it("Property 7: an invalid chosen index throws RangeError and leaves state unchanged", () => {
    fc.assert(
      fc.property(
        missCountArb,
        fc.oneof(
          fc.constant(-1),
          fc.constant(3),  // options.length for makeQuestion (which has 3 options)
          fc.constant(100),
          fc.double({ noNaN: true, noDefaultInfinity: true }).filter(
            (n) => !Number.isInteger(n)
          )
        ),
        (missCount, invalidChosen) => {
          const questions = makeQuestions(missCount.length);
          const battle = new Battle(questions);

          const ghostHpBefore = battle.ghostHp;
          const playerHpBefore = battle.playerHp;
          const currentBefore = battle.current();

          expect(() => battle.answer(invalidChosen)).toThrow(RangeError);

          expect(battle.ghostHp).toBe(ghostHpBefore);
          expect(battle.playerHp).toBe(playerHpBefore);
          expect(battle.current()).toBe(currentBefore);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("Constructor throws on empty question list", () => {
    expect(() => new Battle([])).toThrow();
  });

  it("Constructor throws on non-integer playerMaxHp", () => {
    expect(() => new Battle(makeQuestions(1), 1.5)).toThrow();
  });

  it("Constructor throws on playerMaxHp < 1", () => {
    expect(() => new Battle(makeQuestions(1), 0)).toThrow();
  });

  it("PLAYER_MAX_HP is 3", () => {
    expect(PLAYER_MAX_HP).toBe(3);
  });

  it("Default playerMax equals PLAYER_MAX_HP", () => {
    const battle = new Battle(makeQuestions(2));
    expect(battle.playerMax).toBe(PLAYER_MAX_HP);
  });
});
