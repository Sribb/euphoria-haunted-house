import type { Question } from "./room";

/**
 * The encounter queue. A simple FIFO queue where correct answers remove the question,
 * and wrong answers move it to the back.
 */
export class QuestionQueue {
  private queue: Question[];

  constructor(questions: Question[]) {
    this.queue = [...questions];
  }

  /** The question the player is currently being asked. */
  current(): Question {
    return this.queue[0];
  }

  /** Returns true if the encounter is over. */
  done(): boolean {
    return this.queue.length === 0;
  }

  /**
   * Advance the queue by one answer.
   * - correct = true  → remove the question (unrest decreases)
   * - correct = false → move the question to the back
   *
   * Wrong answers go to the back (not to the front) because on a two-option
   * question, putting it at the front would reveal the correct answer
   * immediately on the very next turn.
   */
  answer(correct: boolean): void {
    const q = this.queue.shift()!;
    if (!correct) this.queue.push(q);
  }
}
