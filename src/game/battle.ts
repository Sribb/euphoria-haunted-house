import type { Question } from "./room";
import { QuestionQueue } from "./encounter";

export const PLAYER_MAX_HP = 3;

export type Turn = {
  question: Question;   // the question this answer was for
  chosen: number;       // the option index the player chose
  correct: boolean;
  firstTry: boolean;    // true only the first time this question is asked in this battle
  ghostHp: number;      // after this turn
  playerHp: number;     // after this turn, after any revive
  revived: boolean;     // a wrong answer took the player to 0 and the lantern was relit to full
  over: boolean;        // the ghost has 0 HP: the battle is won
};

export class Battle {
  readonly ghostMax: number;
  readonly playerMax: number;

  private _ghostHp: number;
  private _playerHp: number;
  private _queue: QuestionQueue;
  private _seen: Set<Question>;

  constructor(questions: Question[], playerMaxHp: number = PLAYER_MAX_HP) {
    if (questions.length === 0) {
      throw new Error("Battle requires at least one question.");
    }
    if (!Number.isInteger(playerMaxHp) || playerMaxHp < 1) {
      throw new Error("playerMaxHp must be a whole number of at least 1.");
    }

    this.ghostMax = questions.length;
    this.playerMax = playerMaxHp;
    this._ghostHp = questions.length;
    this._playerHp = playerMaxHp;
    this._queue = new QuestionQueue(questions);
    this._seen = new Set<Question>();
  }

  get ghostHp(): number {
    return this._ghostHp;
  }

  get playerHp(): number {
    return this._playerHp;
  }

  over(): boolean {
    return this._ghostHp === 0;
  }

  current(): Question {
    if (this.over()) {
      throw new Error("battle is over");
    }
    return this._queue.current();
  }

  answer(chosen: number): Turn {
    if (this.over()) {
      throw new Error("battle is over");
    }

    const question = this._queue.current();

    if (
      !Number.isInteger(chosen) ||
      chosen < 0 ||
      chosen >= question.options.length
    ) {
      throw new RangeError(
        `chosen index ${chosen} is out of range for question with ${question.options.length} options.`
      );
    }

    const firstTry = !this._seen.has(question);
    this._seen.add(question);

    const correct = chosen === question.correct;
    let revived = false;

    if (correct) {
      this._queue.answer(true);
      this._ghostHp--;
    } else {
      this._queue.answer(false);
      this._playerHp--;
      if (this._playerHp <= 0) {
        this._playerHp = this.playerMax;
        revived = true;
      }
    }

    return {
      question,
      chosen,
      correct,
      firstTry,
      ghostHp: this._ghostHp,
      playerHp: this._playerHp,
      revived,
      over: this.over(),
    };
  }
}
