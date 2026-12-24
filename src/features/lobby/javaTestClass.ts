import {
  newJavaClass,
  type NewJavaClassResult,
} from '../workspace/javaClassTemplate';
import type { JavaParameter } from './inferJavaTests';
import type { FileRole, TaskFile } from './lobbyApi';
import { sharedExample } from './sharedClasses';

/** The method the tests call, as the code writes it. */
export type TestedMethod = {
  methodName: string;
  returnType: string;
  parameters: JavaParameter[];
};

/** The name of the case a new file is made with: the wizard asks to replace it. */
const exampleId = 'zmien-mnie';

const values: Record<string, string> = {
  byte: '(byte) 1',
  short: '(short) 1',
  int: '1',
  long: '1L',
  char: "'a'",
  float: '1.5f',
  double: '1.5',
  boolean: 'true',
  Byte: '(byte) 1',
  Short: '(short) 1',
  Integer: '1',
  Long: '1L',
  Character: "'a'",
  Float: '1.5f',
  Double: '1.5',
  Boolean: 'true',
  String: '"tekst"',
  Object: '1',
  Number: '1',
  BigInteger: 'new java.math.BigInteger("1")',
  BigDecimal: 'new java.math.BigDecimal("1.5")',
  ...sharedExample,
};

/** "Map<String, List<Integer>>" → ["String", "List<Integer>"]. */
function typeArguments(type: string) {
  const from = type.indexOf('<');
  if (from < 0) return [];
  const parts: string[] = [];
  let depth = 0;
  let start = from + 1;
  for (let at = start; at < type.length; at++) {
    const char = type[at];
    if (char === '<') depth++;
    else if ((char === ',' && !depth) || (char === '>' && depth-- === 0)) {
      parts.push(type.slice(start, at).trim());
      start = at + 1;
    }
  }
  return parts;
}

/** A value of a type as one writes it in Java, to be replaced by the author. */
function example(type: string): string {
  if (type.endsWith('[]')) {
    const inside = (array: string): string =>
      array.endsWith('[]') ? `{${inside(array.slice(0, -2))}}` : example(array);
    // Java has no "new List<Integer>[]{…}".
    return `new ${type.replace(/<.*>/, '')}${inside(type)}`;
  }
  const name = type.replace(/<.*$/s, '');
  const inside = typeArguments(type).map(example);
  const known = inside.length > 0 && !inside.includes('null');
  if (/^(?:Array|Linked)?List$|^(?:Linked|Tree)?(?:Hash)?Set$/.test(name)) {
    const of = `${name.endsWith('List') ? 'List' : 'Set'}.of(${known ? inside[0] : ''})`;
    return name === 'List' || name === 'Set' ? of : `new ${name}<>(${of})`;
  }
  if (/^(?:Array)?Deque$|^(?:Queue|Collection|Iterable)$/.test(name)) {
    const of = `List.of(${known ? inside[0] : ''})`;
    return /Deque|Queue/.test(name)
      ? `new ${name === 'Queue' ? 'LinkedList' : 'ArrayDeque'}<>(${of})`
      : of;
  }
  if (/^(?:Linked|Tree)?(?:Hash)?Map$/.test(name)) {
    const of = `Map.of(${known ? inside.slice(0, 2).join(', ') : ''})`;
    return name === 'Map' ? of : `new ${name}<>(${of})`;
  }
  return values[name] ?? 'null';
}

/** The example's call: an array of objects given alone would be read as many arguments. */
function exampleCall({ returnType, parameters }: TestedMethod) {
  const types = parameters.map(({ type }) => type);
  const one =
    types.length === 1 && /^(?:[A-Z].*\[\]|.*\[\]\[\])$/.test(types[0]!);
  // A void method is judged by its first argument, as it leaves it.
  const answer = returnType === 'void' ? (types[0] ?? 'int') : returnType;
  const given = [answer, ...types].map(example).join(', ');
  return `tests.${one ? 'equalOne' : 'equal'}("${exampleId}", ${given});`;
}

const anyMethod: TestedMethod = {
  methodName: '',
  returnType: 'int',
  parameters: [{ name: '', type: 'int' }],
};

export const isTestRole = (role: FileRole) =>
  role === 'VISIBLE_TEST' || role === 'HIDDEN_TEST';

/**
 * A new class of tests: not an empty one, whose shape only the example task would show, but one
 * that already calls the task's method, with one case to be replaced.
 */
export function withTests(
  created: NewJavaClassResult,
  method: TestedMethod = anyMethod,
): NewJavaClassResult {
  const [before] = created.content.split('public class ');
  const name = created.qualifiedName.split('.').at(-1)!;
  const call = exampleCall(method);
  const signature =
    method.methodName &&
    `: ${method.methodName}(${method.parameters.map(({ type, name }) => `${type} ${name}`.trim()).join(', ')})`;
  const lines = [
    'import codelobby.testing.Cases;',
    ...(/\b(?:List|Set|Map)\b|Hash|ArrayList|LinkedList|ArrayDeque|Tree(?:Map|Set)/.test(
      call,
    )
      ? ['import java.util.*;']
      : []),
    '',
    `public class ${name} {`,
    '    public static void main(String[] args) throws Exception {',
    '        try (var tests = new Cases()) {',
    `            // nazwa, oczekiwany wynik, argumenty${signature}`,
    `            ${call}`,
    '        }',
    '    }',
    '}',
    '',
  ];
  const content = before + lines.join('\n');
  const at = content.slice(0, content.indexOf(call)).split('\n');
  return {
    ...created,
    content,
    caret: {
      lineNumber: at.length,
      column: at.at(-1)!.length + call.length + 1,
    },
  } as NewJavaClassResult;
}

/** A new file of tests of a kind, beside the tests there are, under a name not taken yet. */
export function newTestsFile(
  files: { path: string; type: FileRole }[],
  role: 'VISIBLE_TEST' | 'HIDDEN_TEST',
  method?: TestedMethod,
): NewJavaClassResult {
  const beside = files.find(
    ({ type, path }) => isTestRole(type) && path.includes('/'),
  );
  const folder = beside?.path.replace(/\/[^/]*$/, '') ?? 'tests';
  const base = role === 'HIDDEN_TEST' ? 'HiddenTests' : 'PublicTests';
  const taken = new Set(files.map(({ path }) => path.trim().toLowerCase()));
  for (let n = 1; ; n++) {
    const created = newJavaClass(folder, base + (n > 1 ? n : ''), 'class');
    // A folder that cannot be a package: the usual place.
    if ('error' in created) return newTestsFile([], role, method);
    if (!taken.has(created.path.toLowerCase()))
      return withTests(created, method);
  }
}

/** Whether a file of tests still has the case it was made with, which says nothing about the task. */
export function hasExampleCase({ type, content }: TaskFile) {
  return isTestRole(type) && content.includes(`"${exampleId}"`);
}
