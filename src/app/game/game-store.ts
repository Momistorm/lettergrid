import { Injectable, computed, signal } from '@angular/core';
import {
  MAX_GUESSES,
  Mark,
  WORD_LENGTH,
  dailyAnswer,
  evaluate,
  isAllowed,
  puzzleNumber,
  randomAnswer,
} from './logic';

export type Mode = 'daily' | 'practice';
export type Status = 'playing' | 'won' | 'lost';

export interface Tile {
  letter: string;
  mark: Mark | null;
}

export interface Stats {
  played: number;
  won: number;
  streak: number;
  bestStreak: number;
  /** Puzzle number of the last daily win, used to continue the streak. */
  lastWon: number | null;
}

const DAILY_KEY = 'lettergrid.daily';
const STATS_KEY = 'lettergrid.stats';
const NO_STATS: Stats = { played: 0, won: 0, streak: 0, bestStreak: 0, lastWon: null };
const EMOJI: Record<Mark, string> = { correct: '🟦', present: '🟧', absent: '⬛' };

@Injectable({ providedIn: 'root' })
export class GameStore {
  readonly mode = signal<Mode>('daily');
  readonly puzzle = signal(puzzleNumber(new Date()));
  readonly answer = signal('');
  readonly guesses = signal<string[]>([]);
  readonly draft = signal('');
  readonly message = signal('');
  readonly stats = signal<Stats>({ ...NO_STATS, ...read<Partial<Stats>>(STATS_KEY) });

  readonly status = computed<Status>(() => {
    const guesses = this.guesses();
    if (guesses.at(-1) === this.answer()) return 'won';
    return guesses.length >= MAX_GUESSES ? 'lost' : 'playing';
  });

  readonly rows = computed<Tile[][]>(() =>
    Array.from({ length: MAX_GUESSES }, (_, row) => {
      const guess = this.guesses()[row];
      const text = guess ?? (row === this.guesses().length ? this.draft() : '');
      const marks = guess ? evaluate(guess, this.answer()) : null;
      return Array.from({ length: WORD_LENGTH }, (_, i) => ({
        letter: text[i] ?? '',
        mark: marks?.[i] ?? null,
      }));
    }),
  );

  /** Best mark seen so far for each letter. */
  readonly keyMarks = computed(() => {
    const rank: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };
    const best = new Map<string, Mark>();
    for (const { letter, mark } of this.rows().flat()) {
      if (!mark) continue;
      const known = best.get(letter);
      if (!known || rank[mark] > rank[known]) best.set(letter, mark);
    }
    return best;
  });

  readonly shareText = computed(() => {
    const score = this.status() === 'won' ? this.guesses().length : 'X';
    const grid = this.guesses().map((guess) =>
      evaluate(guess, this.answer())
        .map((mark) => EMOJI[mark])
        .join(''),
    );
    const label = this.mode() === 'daily' ? `#${this.puzzle()}` : 'practice';
    return [`Lettergrid ${label} ${score}/${MAX_GUESSES}`, '', ...grid].join('\n');
  });

  constructor() {
    this.startDaily();
  }

  startDaily(): void {
    const puzzle = puzzleNumber(new Date());
    const saved = read<{ puzzle: number; guesses: string[] }>(DAILY_KEY);
    const guesses = saved?.puzzle === puzzle && Array.isArray(saved.guesses) ? saved.guesses : [];
    this.puzzle.set(puzzle);
    this.start('daily', dailyAnswer(puzzle), guesses);
  }

  startPractice(): void {
    this.start('practice', randomAnswer(), []);
  }

  /** Loads the new puzzle if the date changed while the page stayed open. */
  refreshDaily(): void {
    if (this.mode() === 'daily' && this.puzzle() !== puzzleNumber(new Date())) {
      this.startDaily();
    }
  }

  press(key: string): void {
    if (this.status() !== 'playing') return;
    this.message.set('');
    if (key === 'Enter') {
      this.submit();
    } else if (key === 'Backspace') {
      this.draft.update((draft) => draft.slice(0, -1));
    } else if (/^[a-z]$/i.test(key) && this.draft().length < WORD_LENGTH) {
      this.draft.update((draft) => draft + key.toLowerCase());
    }
  }

  private start(mode: Mode, answer: string, guesses: string[]): void {
    this.mode.set(mode);
    this.answer.set(answer);
    this.guesses.set(guesses);
    this.draft.set('');
    this.message.set('');
  }

  private submit(): void {
    const guess = this.draft();
    if (guess.length < WORD_LENGTH) {
      this.message.set('Not enough letters');
      return;
    }
    if (!isAllowed(guess)) {
      this.message.set('Not in the word list');
      return;
    }
    this.guesses.update((guesses) => [...guesses, guess]);
    this.draft.set('');

    if (this.mode() === 'daily') {
      write(DAILY_KEY, { puzzle: this.puzzle(), guesses: this.guesses() });
      if (this.status() !== 'playing') this.recordResult();
    }
  }

  private recordResult(): void {
    const won = this.status() === 'won';
    const puzzle = this.puzzle();
    this.stats.update((stats) => {
      const streak = won ? (stats.lastWon === puzzle - 1 ? stats.streak + 1 : 1) : 0;
      return {
        played: stats.played + 1,
        won: stats.won + (won ? 1 : 0),
        streak,
        bestStreak: Math.max(stats.bestStreak, streak),
        lastWon: won ? puzzle : stats.lastWon,
      };
    });
    write(STATS_KEY, this.stats());
  }
}

// Storage can be blocked or full, for example in private windows. The game
// still works then, it just does not remember progress.
function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignored on purpose, see above.
  }
}
