import { describe, expect, it } from 'vitest';
import { completedLine } from '../src/features/workspace/java/completeStatement';
import { reindented } from '../src/features/workspace/java/reindent';

/** Files whose every line stands where IntelliJ IDEA 2025.3 puts it with its default style. */
const files = Object.entries(
  import.meta.glob<string>('./fixtures/reindent/*.java', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
).map(([path, code]): [string, string] => [
  path.slice(path.lastIndexOf('/') + 1),
  code.replace(/\r\n/g, '\n'),
]);

/** The same code with its lines standing anyhow (but not in a text block, which is a value). */
function scattered(code: string) {
  let quoted = false;
  return code
    .split('\n')
    .map((line, index) => {
      const inside = quoted;
      if (line.split('"""').length % 2 === 0) quoted = !quoted;
      return inside || !line.trim()
        ? line
        : ' '.repeat(1 + ((index * 7) % 13)) + line.trim();
    })
    .join('\n');
}

describe('indenting Java anew (Ctrl+Alt+L)', () => {
  it.each(files)('puts the lines of %s where IntelliJ does', (_, code) => {
    expect(reindented(code)).toBe(code);
    expect(reindented(scattered(code))).toBe(code);
  });

  it('changes only blanks at the start of lines, also in code half written', () => {
    const bare = (code: string) => code.replace(/^[ \t]+/gm, '');
    for (const [, code] of files)
      for (let cut = 0; cut < code.length; cut += 37) {
        const half =
          code.slice(0, cut) + code.slice(cut + 1 + ((cut * 13) % 90));
        expect(bare(reindented(half))).toBe(bare(half));
      }
  });

  it('leaves a line put aside at the first column, and the value of a text block', () => {
    const code = `class A {
//    int old;
    String text = """
  kept
        as it is
      """;
}
`;
    expect(reindented(code)).toBe(code);
  });
});

describe('finishing a statement (Ctrl+Shift+Enter)', () => {
  it.each([
    ['return fib(n - 1', 'return fib(n - 1)'],
    ['throw new IllegalArgumentException("x"', null],
    ['int half = (a + b) / 2', null],
    ['new Thread(r)', null],
    ['return max(a, b) * 2', null],
    ['assert check(x)', null],
    ['System.out.println(")"', 'System.out.println(")")'],
    ['list.forEach(x -> add(x', 'list.forEach(x -> add(x))'],
    ['sum(a, b)', null],
    ['} while (i < n)', null],
    // A head with its statement on the same line is finished already.
    ['if (a[i] > max) max = a[i]', null],
    ['if (n < 2) return n', null],
    ['if (n < 2) run(n)', null],
    ['if (a > b) max = Math.max(a, b', null],
    ['for (int x : nums) sum += x', null],
    ['while (!done) step()', null],
    ['else max = b', null],
    ['} else return -1', null],
    ['else run(n)', null],
    ['else if (a > b) max = a', null],
  ])('ends „%s” with a semicolon', (line, closed) => {
    expect(completedLine(`    ${line}`)).toEqual({
      closed: `    ${closed ?? (line.split('(').length > line.split(')').length ? `${line})` : line)}`,
      ends: 'semicolon',
    });
  });

  it.each([
    'for (int i = 0; i < n; i++)',
    'while ((line = in.readLine()) != null)',
    'if (a == b)',
    'if ((a == b) && !(c || d))',
    'else',
    'else if (x > 0)',
    '} else if (x > 0)',
    '} else',
    '} catch (IOException e)',
    'try (var in = open())',
    'try',
    'do',
    'switch (day)',
    'public int sum(int a, int b)',
    'static <T> void swap(T[] items, int i)',
    'Map<String, List<Integer>> byName(int[] ids) throws IOException',
    'public Point(int x)',
    'class Node<T> extends Base',
    'record Point(int x, int y)',
    'enum Color',
    'for (int i = 0; i < n; i++) for (int j = 0; j < n; j++)',
    'for (int x : arr) if (x > max)',
  ])('opens a block after „%s”', (line) => {
    expect(completedLine(line)).toEqual({ closed: line, ends: 'block' });
  });

  it('only goes on to the next line where nothing is missing', () => {
    for (const line of ['', '    ', 'int a = 1;', 'void run() {', '}'])
      expect(completedLine(line).ends).toBe('nothing');
  });
});
