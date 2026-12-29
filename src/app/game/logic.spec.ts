import { dailyAnswer, evaluate, isAllowed, puzzleNumber } from './logic';
import { ALLOWED, ANSWERS } from './words';

const marks = (guess: string, answer: string) =>
  evaluate(guess, answer)
    .map((mark) => mark[0])
    .join('');

describe('evaluate', () => {
  it.each([
    ['crane', 'crane', 'ccccc'],
    ['moist', 'crane', 'aaaaa'],
    ['nacre', 'crane', 'ppppc'],
    // Repeated letters in the guess only count as often as in the answer.
    ['allay', 'llama', 'pcppa'],
    ['geese', 'crepe', 'aacac'],
    ['eerie', 'crepe', 'papac'],
  ])('marks %s against %s as %s', (guess, answer, expected) => {
    expect(marks(guess, answer)).toBe(expected);
  });
});

describe('daily puzzle', () => {
  it('counts local calendar days', () => {
    expect(puzzleNumber(new Date(2026, 11, 29, 0, 0))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 29, 23, 59))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 30, 0, 0))).toBe(2);
    expect(puzzleNumber(new Date(2027, 11, 29))).toBe(366);
  });

  it('always has an answer', () => {
    expect(dailyAnswer(1)).toBe(ANSWERS[0]);
    expect(dailyAnswer(ANSWERS.length + 1)).toBe(ANSWERS[0]);
    expect(dailyAnswer(0)).toBe(ANSWERS.at(-1));
  });
});

describe('word lists', () => {
  it('contain unique five-letter words, and every answer is allowed', () => {
    for (const list of [ANSWERS, ALLOWED]) {
      expect(new Set(list).size).toBe(list.length);
      expect(list.filter((word) => !/^[a-z]{5}$/.test(word))).toEqual([]);
    }
    expect(ANSWERS.filter((word) => !isAllowed(word))).toEqual([]);
    expect(isAllowed('zzzzz')).toBe(false);
  });
});
