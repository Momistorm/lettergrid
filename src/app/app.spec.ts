import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStore } from './game/game-store';
import { dailyAnswer } from './game/logic';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 29, 12) });
  });
  afterEach(() => vi.useRealTimers());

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

  const wrongWord = () => (dailyAnswer(1) === 'crane' ? 'moist' : 'crane');

  it('wins the daily puzzle and shows the statistics', () => {
    const { element, type, game } = setup();
    type(wrongWord());
    type(dailyAnswer(1));
    expect(element.querySelector('.message')?.textContent).toContain('Solved in 2 of 6');
    expect(element.querySelectorAll('.tile.correct').length).toBeGreaterThanOrEqual(5);
    expect(game.stats()).toMatchObject({ played: 1, won: 1, streak: 1 });
    expect(game.shareText()).toContain('Lettergrid #1 2/6');
  });

  it('reveals the word after six wrong guesses', () => {
    const { element, type, game } = setup();
    for (let i = 0; i < 6; i++) type(wrongWord());
    expect(game.status()).toBe('lost');
    expect(element.querySelector('.message')?.textContent).toContain(dailyAnswer(1));
    expect(game.stats()).toMatchObject({ played: 1, won: 0, streak: 0 });
  });

  it('rejects short and unknown words without using a guess', () => {
    const { element, type, game } = setup();
    type('cat');
    expect(element.querySelector('.message')?.textContent).toContain('Not enough letters');
    type('zz'); // Fills the draft up to "catzz".
    expect(element.querySelector('.message')?.textContent).toContain('Not in the word list');
    expect(game.guesses()).toEqual([]);
  });

  it('restores the daily game after a reload and starts fresh the next day', () => {
    setup().type(wrongWord());
    TestBed.resetTestingModule();
    const { game } = setup();
    expect(game.guesses()).toEqual([wrongWord()]);

    vi.setSystemTime(new Date(2026, 11, 30, 0, 1));
    game.refreshDaily();
    expect(game.puzzle()).toBe(2);
    expect(game.guesses()).toEqual([]);
  });

  it('continues the streak on consecutive days only', () => {
    const { type, game } = setup();
    type(dailyAnswer(1));
    vi.setSystemTime(new Date(2026, 11, 30));
    game.refreshDaily();
    type(dailyAnswer(2));
    expect(game.stats().streak).toBe(2);
    vi.setSystemTime(new Date(2027, 0, 1));
    game.refreshDaily();
    type(dailyAnswer(4));
    expect(game.stats()).toMatchObject({ streak: 1, bestStreak: 2 });
  });

  it('does not count practice games', () => {
    const { type, game } = setup();
    game.startPractice();
    type(game.answer());
    expect(game.status()).toBe('won');
    expect(game.stats().played).toBe(0);
  });
});
