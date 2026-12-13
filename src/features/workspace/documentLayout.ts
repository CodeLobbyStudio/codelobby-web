import {
  readTaskConstraints,
  readTaskDescription,
  readTaskExamples,
  readTaskParameters,
  readTaskReturn,
  splitExampleInput,
} from './formatTaskDescription';

/** What the document shows, read from the task's saved text. */
export function readDocument(description: string) {
  const { overview, sections } = readTaskDescription(description);
  const content = (title: string) =>
    sections.find((section) => section.title === title)?.content ?? '';
  const parameters = readTaskParameters(content('Parametry'));
  return {
    overview,
    sections,
    method: content('Metoda'),
    parameters: parameters.parameters,
    notes: parameters.rest,
    returns: readTaskReturn(content('Zwraca')).description,
    names: parameters.parameters.map(({ name }) => name),
    examples: readTaskExamples(content('Przykłady')).map((fields) => {
      const field = (label: string) =>
        fields.find((item) => item.label === label)?.value ?? '';
      return {
        input: field('Wejście'),
        output: tidyValue(field('Wynik')),
        why: field('Wyjaśnienie'),
      };
    }),
    // A line of its own is a constraint of its own, also in tasks saved with several in one.
    constraints: readTaskConstraints(content('Ograniczenia')).flatMap((text) =>
      text
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*[-*•–]\s+/, '').trim())
        .filter(Boolean),
    ),
  };
}

/**
 * A part of a text: a paragraph, a list written with "- " at the start of its lines, or a piece of
 * code (several lines, each marked as code, or put between two lines of ```).
 */
export type TextBlock =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'list'; items: string[] };

/** A line that is code from its first letter to its last, as „Oznacz jako kod” makes it. */
const codeLine = /^(\s*)`([^`]+)`\s*$/;

/** The line before and after a piece of code in Markdown: ```, at the front with its language. */
const fence = /^\s*```[\w+#-]*\s*$/;

/** Paragraphs whose every line is code are one piece of code, with its indents and empty lines. */
function joinCode(blocks: TextBlock[]) {
  const joined: TextBlock[] = [];
  for (const block of blocks) {
    const lines = block.kind === 'text' ? block.text.split('\n') : [];
    const last = joined.at(-1);
    const isCode =
      lines.length > (last?.kind === 'code' ? 0 : 1) &&
      lines.every((line) => codeLine.test(line));
    if (!isCode) {
      joined.push(block);
      continue;
    }
    const text = lines.map((line) => line.replace(codeLine, '$1$2')).join('\n');
    if (last?.kind === 'code') last.text += '\n\n' + text;
    else joined.push({ kind: 'code', text });
  }
  return joined;
}

/**
 * The author's text cut into paragraphs (a blank line between them) and lists (lines that start
 * with "- ", "* " or "•"). An indented line belongs to the item above it.
 */
export function readTextBlocks(content: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let apart = true;
  const lines = content.split(/\r?\n/);
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at];
    if (fence.test(line)) {
      const end = lines.findIndex(
        (other, index) => index > at && /^\s*```\s*$/.test(other),
      );
      const code = lines.slice(at + 1, Math.max(end, at + 1));
      if (code.some((inside) => inside.trim())) {
        blocks.push({ kind: 'code', text: code.join('\n').trimEnd() });
        at = end;
        apart = true;
        continue;
      }
    }
    if (!line.trim()) {
      apart = true;
      continue;
    }
    const item = /^\s*[-*•–]\s+(\S.*)$/.exec(line)?.[1].trimEnd();
    const last = blocks.at(-1);
    if (item !== undefined) {
      if (last?.kind === 'list') last.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
    } else if (last?.kind === 'list' && !apart && /^\s/.test(line))
      last.items[last.items.length - 1] += ' ' + line.trim();
    else if (last?.kind === 'text' && !apart)
      last.text += '\n' + line.trimEnd();
    else blocks.push({ kind: 'text', text: line.trimEnd() });
    apart = false;
  }
  return joinCode(blocks);
}

/**
 * Text cut into words and code: what the author marked (`like this`), and calls written without
 * the marks, such as put(3) or get(key). Only a call with plain values or the parameters' names
 * in it counts, so "klucz(e)" and "O(n)" stay words. Odd parts are the code.
 */
export function splitCode(content: string, names: readonly string[] = []) {
  const value = /^(?:-?\d[\w.]*|"[^"]*"|'[^']*'|true|false|null)$/;
  const parts: string[] = [''];
  content.split(/`([^`\r\n]+)`/).forEach((part, index) => {
    if (index % 2) {
      parts.push(part, '');
      return;
    }
    let from = 0;
    for (const call of part.matchAll(
      /(?<![\p{L}\p{N}_$.])[a-z_$][\w$]*\(([^()\r\n]*)\)/gu,
    )) {
      const values = call[1].split(',').map((text) => text.trim());
      const plain =
        !call[1].trim() ||
        values.every((text) => value.test(text) || names.includes(text));
      if (!plain) continue;
      parts[parts.length - 1] += part.slice(from, call.index);
      parts.push(call[0], '');
      from = call.index + call[0].length;
    }
    parts[parts.length - 1] += part.slice(from);
  });
  return parts;
}

type List = { open: string; items: string[]; close: string };

/** A list of short plain values ("[1, 20, 3]", "List.of(1, 2)"), or undefined. */
function readList(value: string): List | undefined {
  const match = /^([\w.]*[[{(])([^[\]{}()]+)([\]})])$/.exec(value.trim());
  if (!match) return undefined;
  const items = match[2].split(',').map((item) => item.trim());
  if (items.length < 2) return undefined;
  const plain = /^(?:-?[\w.]{1,10}|"[^"\\]{0,8}"|'[^'\\]')$/;
  if (!items.every((item) => plain.test(item))) return undefined;
  return { open: match[1], items, close: match[3] };
}

/** The lists written so that their items stand one under another. */
function alignLists(lists: List[]) {
  const widths = lists[0].items.map((_, at) =>
    Math.max(...lists.map(({ items }) => items[at].length)),
  );
  return lists.map(
    ({ open, items, close }) =>
      open +
      items.map((item, at) => item.padStart(widths[at])).join(', ') +
      close,
  );
}

/** A list of plain values with a space after each comma; anything else as the author wrote it. */
function tidyValue(value: string) {
  const list = readList(value);
  return list ? alignLists([list])[0] : value;
}

/**
 * An expected value and the one that came instead, written so that their items stand one under
 * another. What differs is told apart: single items of two lists as long as each other, else the
 * whole value.
 */
export function compareValues(expected: string, actual: string) {
  const lists = [readList(expected), readList(actual)];
  const [wanted, got] = lists;
  if (!wanted || !got || wanted.items.length !== got.items.length)
    return {
      expected: tidyValue(expected),
      actual: [{ text: tidyValue(actual), differs: expected !== actual }],
    };
  const [above, below] = alignLists([wanted, got]).map((text) =>
    text.split(/(?<=, )/),
  );
  return {
    expected: above.join(''),
    actual: below.flatMap((text, at) => {
      const item = got.items[at];
      const start = text.lastIndexOf(item);
      return [
        { text: text.slice(0, start), differs: false },
        { text: item, differs: item !== wanted.items[at] },
        { text: text.slice(start + item.length), differs: false },
      ].filter((part) => part.text);
    }),
  };
}

/** The inner lists of a list of lists ("[[1, 2], [3, 4]]"), or undefined. */
function readInnerLists(value: string) {
  const match = /^([[{])\s*([[{].*[\]}])\s*([\]}])$/s.exec(value.trim());
  if (!match) return undefined;
  const lists = match[2].split(/(?<=[\]}])\s*,\s*(?=[[{])/);
  // Only one level deep, without a text that itself has brackets in it.
  return lists.every((list) => /^[[{][^[\]{}]*[\]}]$/.test(list))
    ? { open: match[1], lists, close: match[3] }
    : undefined;
}

/**
 * One value of an example in the pieces that stay whole when it wraps. A table of numbers (inner
 * lists of three or more) is written as rows under each other; pairs go on in one line.
 */
export function valuePieces(value: string): {
  pieces: string[];
  rows: boolean;
} {
  const inner = readInnerLists(value);
  if (!inner || inner.lists.length < 2) return { pieces: [value], rows: false };
  const { open, lists, close } = inner;
  const read = lists.map(readList);
  const table = read.filter((list) => list !== undefined);
  const count = table[0]?.items.length ?? 0;
  const rows =
    table.length === lists.length &&
    count > 2 &&
    table.every(({ items }) => items.length === count);
  const shown = rows ? alignLists(table) : lists;
  return {
    pieces: shown.map(
      (list, at) =>
        (at === 0 ? open : rows ? ' ' : '') +
        list +
        (at === shown.length - 1 ? close : ','),
    ),
    rows,
  };
}

/** In rem: one character of code, and the panel's padding with its scrollbar around the text. */
const character = 0.4875;
const aroundText = 3.5;
const panel = { narrowest: 29, widest: 38 };
const widestLine = Math.floor((panel.widest - aroundText - 1.5) / character);

/** An example's input as one line per parameter: the names (padded) and their values. */
export function exampleLines(input: string, names: readonly string[]) {
  return valueLines(
    names.length
      ? splitExampleInput(input, [...names]).map((value) => value.trim())
      : [input],
    names,
  );
}

/** One line per parameter from the values themselves. */
export function valueLines(written: string[], names: readonly string[]) {
  const values = written.map(tidyValue);
  const width = Math.max(0, ...names.map((name) => name.length));
  // The names and " = " after them, in characters.
  const hang = width ? width + 3 : 0;

  // Lists that go together (as many items in each) get their items one under another.
  const groups = new Map<string, { at: number; list: List }[]>();
  const together = new Set<number>();
  values.forEach((value, at) => {
    const list = readList(value);
    if (!list) return;
    const key = `${list.items.length} ${list.open.length}`;
    groups.set(key, [...(groups.get(key) ?? []), { at, list }]);
  });
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const aligned = alignLists(group.map(({ list }) => list));
    if (hang + aligned[0].length > widestLine) continue;
    group.forEach(({ at }, index) => {
      values[at] = aligned[index];
      together.add(at);
    });
  }
  return {
    hang,
    lines: values.map((value, at) => ({
      name: names[at] ?? '',
      pad: width - (names[at] ?? '').length,
      value,
      together: together.has(at),
    })),
    longest: hang + Math.max(...values.map(longestLine)),
  };
}

function longestLine(value: string) {
  const { pieces, rows } = valuePieces(value);
  const lines = rows ? pieces : pieces.join(' ').split('\n');
  return Math.max(...lines.map((line) => line.length));
}

/** How wide the longest line of the examples is with its block around it, in rem. */
export function widestExample({
  examples,
  names,
}: Pick<ReturnType<typeof readDocument>, 'examples' | 'names'>) {
  const longest = Math.max(
    0,
    ...examples.map(({ input, output }) =>
      Math.max(exampleLines(input, names).longest, longestLine(output)),
    ),
  );
  return longest * character + 1.5;
}

/**
 * How wide the panel with this description reads best, in rem: about 60 characters of text in a
 * line, and wider (up to a limit that leaves room for the code) when an example would not fit in
 * one line.
 */
export function descriptionPanelWidth(description: string) {
  const width = widestExample(readDocument(description)) + aroundText;
  return Math.min(
    panel.widest,
    Math.max(panel.narrowest, Math.ceil(width * 4) / 4),
  );
}
