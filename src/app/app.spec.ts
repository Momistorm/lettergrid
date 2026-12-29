import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStore } from './game/game-store';
import { PASSWORD, WORDS } from './riddle';

describe('riddle settings', () => {
  it('has words made of a to z only, and a password', () => {
    expect(WORDS.length).toBeGreaterThan(0);
    expect(WORDS.filter((word) => !/^[a-z]+$/.test(word))).toEqual([]);
    expect(PASSWORD).not.toBe('');
  });
});

describe('App', () => {
  beforeEach(() => localStorage.clear());

  function setup() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const type = (text: string) => {
      for (const key of [...text, 'Enter']) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key }));
      }
      fixture.detectChanges();
    };
    return { element, type, game: TestBed.inject(GameStore) };
  }

  const wrong = (word: string) => (word[0] === 'z' ? 'y' : 'z').repeat(word.length);

  it('shows the password only after every word is solved in order', () => {
    const { element, type } = setup();
    WORDS.forEach((word, i) => {
      expect(element.textContent).toContain(`Word ${i + 1} of ${WORDS.length}`);
      expect(element.querySelectorAll('.row:first-child .tile').length).toBe(word.length);
      expect(element.textContent).not.toContain(PASSWORD);
      type(word);
      if (i < WORDS.length - 1) type(''); // Enter goes to the next word.
    });
    expect(element.querySelector('.password')?.textContent).toBe(PASSWORD);
  });

  it('accepts any letters as a guess, but not too few', () => {
    const { element, type, game } = setup();
    type('z');
    expect(element.textContent).toContain('Not enough letters');
    expect(game.guesses()).toEqual([]);
    type(wrong(WORDS[0])); // Extra letters beyond the word length are ignored.
    expect(game.guesses().length).toBe(1);
  });

  it('lets the player retry the same word after six misses', () => {
    const { element, type, game } = setup();
    for (let i = 0; i < 6; i++) type(wrong(WORDS[0]));
    expect(game.status()).toBe('failed');
    element.querySelector<HTMLButtonElement>('.next button')?.click();
    expect(game.status()).toBe('playing');
    expect(game.level()).toBe(0);
    expect(game.guesses()).toEqual([]);
  });

  it('keeps the progress after a reload', () => {
    const first = setup();
    first.type(WORDS[0]);
    first.type('');
    first.type(wrong(WORDS[1]));
    TestBed.resetTestingModule();
    const { game } = setup();
    expect(game.level()).toBe(1);
    expect(game.guesses()).toEqual([wrong(WORDS[1])]);
  });
});
