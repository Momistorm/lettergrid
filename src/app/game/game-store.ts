import { Injectable, computed, signal } from '@angular/core';
import { WORDS } from '../riddle';
import { MAX_GUESSES, Mark, evaluate } from './logic';

export type Status = 'playing' | 'solved' | 'failed' | 'finished';

export interface Tile {
  letter: string;
  mark: Mark | null;
}

interface Progress {
  /** The words this progress belongs to, so that editing them resets it. */
  words: string;
  level: number;
  guesses: string[];
}

const STORAGE_KEY = 'lettergrid.riddle';

@Injectable({ providedIn: 'root' })
export class GameStore {
  /** Index of the current word. */
  readonly level = signal(0);
  readonly guesses = signal<string[]>([]);
  readonly draft = signal('');
  readonly message = signal('');

  readonly answer = computed(() => WORDS[this.level()]);

  readonly status = computed<Status>(() => {
    const guesses = this.guesses();
    if (guesses.at(-1) === this.answer()) {
      return this.level() === WORDS.length - 1 ? 'finished' : 'solved';
    }
    return guesses.length >= MAX_GUESSES ? 'failed' : 'playing';
  });

  readonly rows = computed<Tile[][]>(() =>
    Array.from({ length: MAX_GUESSES }, (_, row) => {
      const guess = this.guesses()[row];
      const text = guess ?? (row === this.guesses().length ? this.draft() : '');
      const marks = guess ? evaluate(guess, this.answer()) : null;
      return Array.from({ length: this.answer().length }, (_, i) => ({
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

  constructor() {
    const saved = load();
    if (saved?.words === WORDS.join()) {
      this.level.set(saved.level);
      this.guesses.set(saved.guesses);
    }
  }

  press(key: string): void {
    if (this.status() !== 'playing') {
      if (key === 'Enter') this.continue();
      return;
    }
    this.message.set('');
    if (key === 'Enter') {
      this.submit();
    } else if (key === 'Backspace') {
      this.draft.update((draft) => draft.slice(0, -1));
    } else if (/^[a-z]$/i.test(key) && this.draft().length < this.answer().length) {
      this.draft.update((draft) => draft + key.toLowerCase());
    }
  }

  /** Goes to the next word, or tries the same word again after six misses. */
  continue(): void {
    const status = this.status();
    if (status === 'playing' || status === 'finished') return;
    if (status === 'solved') this.level.update((level) => level + 1);
    this.guesses.set([]);
    this.save();
  }

  private submit(): void {
    if (this.draft().length < this.answer().length) {
      this.message.set('Not enough letters');
      return;
    }
    this.guesses.update((guesses) => [...guesses, this.draft()]);
    this.draft.set('');
    this.save();
  }

  // Storage can be blocked or full, for example in private windows. The game
  // still works then, it just does not survive a reload.
  private save(): void {
    const progress: Progress = {
      words: WORDS.join(),
      level: this.level(),
      guesses: this.guesses(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignored on purpose, see above.
    }
  }
}

function load(): Progress | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Progress | null;
  } catch {
    return null;
  }
}
