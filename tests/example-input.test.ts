import { describe, expect, it } from 'vitest';
import {
  joinExampleInput,
  readMethodSignature,
  splitExampleInput,
} from '../src/features/workspace/formatTaskDescription';

describe('the input of an example', () => {
  it.each([
    ['liczby', 'próg'],
    ['słowo', 'n'],
  ])('is read back as it was written, letter by letter: %s, %s', (...names) => {
    let input = '';
    const type = (at: number, text: string) => {
      for (let length = 1; length <= text.length; length++) {
        const values = splitExampleInput(input, names);
        values[at] = text.slice(0, length);
        input = joinExampleInput(values, names);
      }
    };
    type(0, '[1, 2]');
    type(1, '5');
    expect(splitExampleInput(input, names)).toEqual(['[1, 2]', '5']);
    expect(
      splitExampleInput(`${names[0]} = [1, 2], ${names[1]} = 5`, names),
    ).toEqual(['[1, 2]', '5']);
  });

  it('keeps the lines of a text that look like assignments', () => {
    const names = ['config', 'key'];
    const config = '"""\nwidth = 3\nheight = 4\n"""';
    const input = joinExampleInput([config, '"width"'], names);
    expect(splitExampleInput(input, names)).toEqual([config, '"width"']);
    // A parameter given a new name still finds its value by its place.
    expect(splitExampleInput('a = 1\nb = 2', ['a', 'limit'])).toEqual([
      '1',
      '2',
    ]);
  });

  it('has the names of the method, whatever letters they have', () => {
    expect(readMethodSignature('`int policz(int[] liczby, int próg)`')).toEqual(
      {
        returnType: 'int',
        name: 'policz',
        parameters: [
          { type: 'int[]', name: 'liczby' },
          { type: 'int', name: 'próg' },
        ],
      },
    );
  });
});
