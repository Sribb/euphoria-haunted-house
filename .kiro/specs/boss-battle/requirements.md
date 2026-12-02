# Requirements Document

## Introduction

This feature replaces the linear encounter queue with a turn-based boss battle module (`src/game/battle.ts`). The ghost and the player each have an HP bar. Each turn the ghost attacks with a lesson question; the player's answer choices are the moves. A correct answer damages the ghost; a wrong answer damages the player. The battle ends when the ghost reaches 0 HP. The module is a pure TypeScript class with no DOM, no three.js and no sound. A parallel developer is building the battle screen against the fixed interface below; the interface must not change.

## Glossary

- **Battle**: The `Battle` class in `src/game/battle.ts`. It owns all state for one ghost encounter.
- **Turn**: The `Turn` object returned by `Battle.answer()`. It is a snapshot of one answer and the resulting state.
- **ghostHp**: The number of questions not yet answered correctly. Starts at `questions.length`, decrements by 1 on each correct answer, reaches 0 when the battle is won.
- **playerHp**: The player's lantern strength. Starts at `playerMax` (default `PLAYER_MAX_HP = 3`), decremented by 1 on a wrong answer, never below 1 (the lantern is relit when it would reach 0).
- **Revive**: When a wrong answer would take `playerHp` to 0, `playerHp` is reset to `playerMax` and `Turn.revived` is `true`.
- **firstTry**: `true` on a `Turn` exactly when this is the first time this question has been presented in this battle.
- **QuestionQueue**: The existing class in `src/game/encounter.ts`. `Battle` delegates wrong-answer re-queuing to it.

## Requirements

### Requirement 1: Ghost HP

**User Story:** As a player, I want to see the ghost weaken each time I answer correctly, so that I know I am making progress.

#### Acceptance Criteria

1. WHEN a `Battle` is constructed with `N` questions, `ghostMax` SHALL equal `N` and `ghostHp` SHALL equal `N`.
2. WHEN the player answers correctly, `ghostHp` SHALL decrease by exactly 1.
3. WHEN the player answers incorrectly, `ghostHp` SHALL not change.
4. `ghostHp` SHALL always be between 0 and `ghostMax` inclusive.

### Requirement 2: Player HP

**User Story:** As a player, I want my lantern to flicker when I answer wrong but never go out for good, so that wrong answers teach me rather than punish me.

#### Acceptance Criteria

1. WHEN a `Battle` is constructed, `playerMax` SHALL equal the `playerMaxHp` argument (defaulting to `PLAYER_MAX_HP = 3`) and `playerHp` SHALL equal `playerMax`.
2. WHEN the player answers correctly, `playerHp` SHALL not change.
3. WHEN the player answers incorrectly and `playerHp` is greater than 1, `playerHp` SHALL decrease by exactly 1 and `Turn.revived` SHALL be `false`.
4. WHEN the player answers incorrectly and `playerHp` equals 1, `playerHp` SHALL be reset to `playerMax` and `Turn.revived` SHALL be `true`.
5. `playerHp` SHALL always be between 1 and `playerMax` inclusive after any turn.

### Requirement 3: Question sequencing

**User Story:** As a player, I want wrong answers to come back later (not immediately), so that I am not handed the correct answer on the next turn.

#### Acceptance Criteria

1. `Battle` SHALL delegate question ordering to `QuestionQueue` from `src/game/encounter.ts`, reusing it rather than copying its logic.
2. WHEN the player answers correctly, the current question SHALL be removed from the queue.
3. WHEN the player answers incorrectly and two or more questions remain, the current question SHALL go to the back of the queue and SHALL NOT be presented again on the very next turn.
4. `Turn.firstTry` SHALL be `true` exactly the first time a given question is presented in a battle, and `false` on every subsequent presentation of that same question.

### Requirement 4: Battle lifecycle

**User Story:** As a player, I want the battle to end exactly when the ghost's HP reaches 0, with no way to continue past that point.

#### Acceptance Criteria

1. `Battle.over()` SHALL return `true` if and only if `ghostHp` equals 0.
2. WHEN `over()` is `true`, `Battle.current()` SHALL throw an `Error`.
3. WHEN `over()` is `true`, `Battle.answer()` SHALL throw an `Error`.
4. The battle SHALL always end: for any non-empty question list and any answer strategy, repeated calls to `answer()` will eventually make `over()` return `true`.

### Requirement 5: Input validation

**User Story:** As a developer, I want the Battle constructor and answer method to reject bad inputs immediately, so that integration bugs surface as clear errors rather than silent corruption.

#### Acceptance Criteria

1. WHEN the constructor is called with an empty question list, it SHALL throw an `Error`.
2. WHEN the constructor is called with a `playerMaxHp` that is not a whole number greater than or equal to 1, it SHALL throw an `Error`.
3. WHEN `answer()` is called with a `chosen` index that is not a non-negative integer less than `current().options.length`, it SHALL throw a `RangeError`.
4. WHEN `answer()` throws a `RangeError`, `ghostHp`, `playerHp` and `current()` SHALL be unchanged.
