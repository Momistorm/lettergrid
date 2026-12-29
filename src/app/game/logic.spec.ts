import { evaluate } from './logic';

describe('evaluate', () => {
  it.each([
    ['crane', 'crane', 'ccccc'],
    ['moist', 'crane', 'aaaaa'],
    ['nacre', 'crane', 'ppppc'],
    // Repeated letters in the guess only count as often as in the answer.
    ['allay', 'llama', 'pcppa'],
    ['geese', 'crepe', 'aacac'],
    ['eerie', 'crepe', 'papac'],
    ['zzzzzzzz', 'umbrella', 'aaaaaaaa'],
  ])('marks %s against %s as %s', (guess, answer, expected) => {
    const marks = evaluate(guess, answer).map((mark) => mark[0]);
    expect(marks.join('')).toBe(expected);
  });
});
