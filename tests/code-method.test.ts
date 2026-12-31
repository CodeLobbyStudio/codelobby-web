import { describe, expect, it } from 'vitest';
import { withCodeMethod } from '../src/features/workspace/codeMethod';

const solution = (body: string) => ({
  path: 'src/Solution.java',
  role: 'EDITABLE' as const,
  content: `public class Solution {\n${body}\n}`,
});

describe('the method in the description, as the task creator shows it', () => {
  it('takes the signature from the code when the task does not name it', () => {
    const description =
      'Policz sumę.\n\n## Parametry\n- `int[] values`: liczby';
    expect(
      withCodeMethod(description, [
        solution('  public static int sum(int[] values) { return 0; }'),
      ]),
    ).toBe(
      'Policz sumę.\n\n## Metoda\n`int sum(int[] values)`\n\n## Parametry\n- `int[] values`: liczby',
    );
  });

  it('keeps a method the task names already', () => {
    const description = 'Policz.\n\n## Metoda\n`int count(String text)`';
    expect(
      withCodeMethod(description, [
        solution('  public static int sum(int[] values) { return 0; }'),
      ]),
    ).toBe(description);
  });

  it('adds nothing when the code does not say which method', () => {
    const description = 'Policz.';
    expect(
      withCodeMethod(description, [
        solution(
          '  public static int a(int x) { return x; }\n  public static int b(int y) { return y; }',
        ),
      ]),
    ).toBe(description);
  });
});
