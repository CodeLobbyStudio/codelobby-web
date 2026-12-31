import { describe, expect, it } from 'vitest';
import { withoutBullet } from '../src/features/lobby/inlineCode';
import {
  findExampleGap,
  splitConstraint,
} from '../src/features/lobby/taskExamples';

const example = (input: string, output: string, explanation = '') => ({
  id: 1,
  input,
  output,
  explanation,
});
const parameters = ['nums', 'k'].map((name, id) => ({
  id,
  name,
  type: 'int',
  description: '',
}));

describe('an example begun and not finished', () => {
  const gap = (one: ReturnType<typeof example>, returnType = 'int') =>
    findExampleGap({ examples: [one], parameters, returnType });

  it('names the value that is missing', () => {
    expect(gap(example('nums = [1, 2]', '3'))).toMatchObject({
      at: 1,
      message: 'Dopisz wartość „k” w przykładzie 1 albo usuń ten przykład.',
    });
    expect(gap(example('nums = [1, 2], k = 2', ''))).toMatchObject({
      at: 'output',
      message: 'Dopisz wynik przykładu 1 albo usuń ten przykład.',
    });
    expect(gap(example('', '', 'Bo tak.'))).toMatchObject({ at: 0 });
  });

  it('lets through a whole one, an empty one and one of a method that returns nothing', () => {
    expect(gap(example('nums = [1, 2], k = 2', '3'))).toBeUndefined();
    expect(gap(example('', ''))).toBeUndefined();
    expect(gap(example('nums = [1], k = 2', ''), 'void')).toBeUndefined();
  });

  it('leaves alone what a saved task came with, until it is changed', () => {
    const saved = example('nums = [1, 2]', '');
    const find = (one: typeof saved) =>
      findExampleGap(
        { examples: [one], parameters, returnType: 'int' },
        { examples: [saved], parameters },
      );

    expect(find(saved)).toBeUndefined();
    // Read again from an unfinished edit, or brought back: the same words in another object.
    expect(find({ ...saved, id: 7 })).toBeUndefined();
    expect(find({ ...saved, input: 'nums = [1]' })).toBeDefined();
  });

  it('asks a saved example for the value of a parameter the method has got since', () => {
    const saved = example('nums = [1, 2]\nk = 2', '3');
    const find = (names: string[]) =>
      findExampleGap(
        {
          examples: [saved],
          parameters: names.map((name, id) => ({
            ...parameters[0]!,
            id,
            name,
          })),
          returnType: 'int',
        },
        { examples: [saved], parameters },
      );
    expect(find(['nums', 'k', 'limit'])).toMatchObject({ at: 2 });
    // Only renamed, it keeps its value; one empty before stays as it was.
    expect(find(['nums', 'limit'])).toBeUndefined();
  });
});

describe('a constraint with several lines', () => {
  it('splits a pasted list, without its own signs and empty lines', () => {
    const text = '• 1 ≤ n ≤ 100\n\n- liczby bez powtórzeń';

    expect(
      splitConstraint(text, text.length, false, withoutBullet).map(
        (line) => line.text,
      ),
    ).toEqual(['1 ≤ n ≤ 100', 'liczby bez powtórzeń']);
  });

  it('keeps the empty line that Enter has just made, for the next one', () => {
    expect(splitConstraint('1 ≤ n\n', 6, true, withoutBullet)).toEqual([
      { text: '1 ≤ n' },
      { text: '', caret: 0 },
    ]);
  });
});
