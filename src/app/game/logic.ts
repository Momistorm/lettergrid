import { ALLOWED, ANSWERS } from './words';

export type Mark = 'correct' | 'present' | 'absent';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

const ALLOWED_SET = new Set([...ALLOWED, ...ANSWERS]);
const MS_PER_DAY = 86_400_000;
// Puzzle #1 was published on 29 December 2026.
const FIRST_DAY = Date.UTC(2026, 11, 29);

export function isAllowed(word: string): boolean {
  return ALLOWED_SET.has(word);
}

/** Marks a guess. Each letter of the answer can only be matched once. */
export function evaluate(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array(guess.length).fill('absent');
  const unmatched = new Map<string, number>();

  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) {
      marks[i] = 'correct';
    } else {
      unmatched.set(answer[i], (unmatched.get(answer[i]) ?? 0) + 1);
    }
  }
  for (let i = 0; i < guess.length; i++) {
    const left = unmatched.get(guess[i]) ?? 0;
    if (marks[i] !== 'correct' && left > 0) {
      marks[i] = 'present';
      unmatched.set(guess[i], left - 1);
    }
  }
  return marks;
}

/** Puzzle number for the player's local calendar date, starting at 1. */
export function puzzleNumber(date: Date): number {
  // Going through UTC keeps daylight saving changes out of the subtraction.
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((day - FIRST_DAY) / MS_PER_DAY) + 1;
}

export function dailyAnswer(puzzle: number): string {
  const n = ANSWERS.length;
  return ANSWERS[(((puzzle - 1) % n) + n) % n];
}

export function randomAnswer(): string {
  return ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
}
