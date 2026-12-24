import { describe, expect, it } from 'vitest';
import { inferJavaTests } from '../src/features/lobby/inferJavaTests';
import {
  newTestsFile,
  withTests,
  type TestedMethod,
} from '../src/features/lobby/javaTestClass';
import type { TaskFile } from '../src/features/lobby/lobbyApi';
import { newJavaClass } from '../src/features/workspace/javaClassTemplate';

const method = (returnType: string, ...types: string[]): TestedMethod => ({
  methodName: 'licz',
  returnType,
  parameters: types.map((type, index) => ({ type, name: 'a' + index })),
});

const call = (tested?: TestedMethod) =>
  newTestsFile([], 'VISIBLE_TEST', tested)
    .content.split('\n')
    .find((line) => line.includes('tests.equal'))
    ?.trim();

describe('a new class of tests', () => {
  it('already calls the method of the task', () => {
    const created = newTestsFile(
      [],
      'HIDDEN_TEST',
      method('List<Integer>', 'int'),
    );
    expect(created.path).toBe('tests/HiddenTests.java');
    expect(created.content).toBe(`import codelobby.testing.Cases;
import java.util.*;

public class HiddenTests {
    public static void main(String[] args) throws Exception {
        try (var tests = new Cases()) {
            // nazwa, oczekiwany wynik, argumenty: licz(int a0)
            tests.equal("zmien-mnie", List.of(1), 1);
        }
    }
}
`);
    // The caret waits at the end of the case to be replaced.
    const line = created.content.split('\n')[created.caret.lineNumber - 1]!;
    expect(line).toContain('zmien-mnie');
    expect(created.caret.column).toBe(line.length + 1);
  });

  it.each([
    [method('int', 'int[]'), 'tests.equal("zmien-mnie", 1, new int[]{1});'],
    [
      method('char[]', 'char', 'long'),
      "tests.equal(\"zmien-mnie\", new char[]{'a'}, 'a', 1L);",
    ],
    [
      method('int[][]', 'int[][]'),
      'tests.equalOne("zmien-mnie", new int[][]{{1}}, new int[][]{{1}});',
    ],
    [
      method('String', 'String[]'),
      'tests.equalOne("zmien-mnie", "tekst", new String[]{"tekst"});',
    ],
    [
      method('String', 'String[]', 'int'),
      'tests.equal("zmien-mnie", "tekst", new String[]{"tekst"}, 1);',
    ],
    [
      method('Map<String, List<Integer>>', 'ArrayList<String>'),
      'tests.equal("zmien-mnie", Map.of("tekst", List.of(1)), new ArrayList<>(List.of("tekst")));',
    ],
    [
      method('Set', 'List<Punkt>'),
      'tests.equal("zmien-mnie", Set.of(), List.of());',
    ],
    [method('boolean'), 'tests.equal("zmien-mnie", true);'],
    [undefined, 'tests.equal("zmien-mnie", 1, 1);'],
  ])('writes values of the types of %o', (tested, expected) => {
    expect(call(tested)).toBe(expected);
  });

  it('keeps the package of the tests there are, under a free name', () => {
    const created = newTestsFile(
      [
        { path: 'tests/pl/algo/PublicTests.java', type: 'VISIBLE_TEST' },
        { path: 'tests/pl/algo/HiddenTests.java', type: 'READ_ONLY' },
      ],
      'HIDDEN_TEST',
    );
    expect(created.path).toBe('tests/pl/algo/HiddenTests2.java');
    expect(created.content).toMatch(
      /^package pl\.algo;\n\nimport codelobby\.testing\.Cases;/,
    );
    expect(created.content).toContain('public class HiddenTests2 {');
  });

  it('must be changed before the task goes on', () => {
    const solution: TaskFile = {
      path: 'src/Solution.java',
      type: 'EDITABLE',
      content:
        'public class Solution { public static int licz(int a) { return 0; } }',
    };
    const created = newJavaClass('src', 'PublicTests', 'class');
    if ('error' in created) throw new Error(created.error);
    const { content } = withTests(created, method('int', 'int'));
    const tests = (text: string): TaskFile[] => [
      solution,
      { path: created.path, type: 'VISIBLE_TEST', content: text },
    ];

    const untouched = inferJavaTests(tests(content));
    expect(untouched.suites).toBeUndefined();
    expect(untouched.errorAt).toBe('public');
    expect(untouched.error).toContain('PublicTests.java');
    const changed = inferJavaTests(
      tests(content.replace('zmien-mnie', 'jeden')),
    );
    expect(changed.error).toBeUndefined();
    expect(changed.suites?.javaPublicTests?.testIds).toEqual(['jeden']);
  });
});
