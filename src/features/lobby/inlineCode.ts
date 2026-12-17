const tick = '`';

/** The text after marking a selection as code, and what to select next. */
export type InlineCodeEdit = { value: string; start: number; end: number };

/**
 * Marks the selected text as inline code (`like this`) or removes the mark.
 * The participant view renders code spans within one line, so a selection
 * across lines marks each line on its own; surrounding spaces stay outside.
 * Without a selection it marks (or unmarks) the word at the caret, and where
 * there is none inserts an empty pair with the caret inside.
 */
export function toggleInlineCode(
  value: string,
  start: number,
  end: number,
): InlineCodeEdit {
  if (start === end) {
    // Inside a mark (also one of several words): the mark goes.
    for (const mark of value.matchAll(/`[^`\n]+`/g)) {
      const to = mark.index + mark[0].length;
      if (start <= mark.index || start >= to) continue;
      return {
        value:
          value.slice(0, mark.index) + mark[0].slice(1, -1) + value.slice(to),
        start: start - 1,
        end: start - 1,
      };
    }
    const word = wordAt(value, start);
    if (word) {
      const { value: next, start: from } = toggleInlineCode(value, ...word);
      // The caret stays where it was in the word.
      const caret = start + from - word[0];
      return { value: next, start: caret, end: caret };
    }
  }
  const selected = value.slice(start, end);

  // The selection sits right inside a mark: `|text|` → remove that mark.
  if (
    start > 0 &&
    value[start - 1] === tick &&
    value[end] === tick &&
    !selected.includes(tick)
  ) {
    return {
      value: value.slice(0, start - 1) + selected + value.slice(end + 1),
      start: start - 1,
      end: end - 1,
    };
  }

  // The selection includes the mark itself: |`text`| → remove it.
  if (
    selected.length >= 2 &&
    selected.startsWith(tick) &&
    selected.endsWith(tick) &&
    !selected.slice(1, -1).includes(tick)
  ) {
    return {
      value: value.slice(0, start) + selected.slice(1, -1) + value.slice(end),
      start,
      end: end - 2,
    };
  }

  if (start === end) {
    return {
      value: value.slice(0, start) + tick + tick + value.slice(end),
      start: start + 1,
      end: start + 1,
    };
  }

  const marked = selected.split('\n');
  const wholeCode = /^\s*`[^`]+`\s*$/;
  // Every line is a mark of its own already: the marks go.
  if (
    marked.length > 1 &&
    marked.some((line) => line.trim()) &&
    marked.every((line) => !line.trim() || wholeCode.test(line))
  ) {
    const plain = selected.replaceAll(tick, '');
    return {
      value: value.slice(0, start) + plain + value.slice(end),
      start,
      end: start + plain.length,
    };
  }

  // Marks inside the selection go first: one inside another would end it.
  const lines = selected
    .replaceAll(tick, '')
    .split('\n')
    .map((line) => {
      const leading = /^\s*/.exec(line)?.[0] ?? '';
      const trailing = /\s*$/.exec(line.slice(leading.length))?.[0] ?? '';
      const core = line.slice(leading.length, line.length - trailing.length);
      return { leading, core, trailing };
    });
  const wrapped = lines
    .map(({ leading, core, trailing }) =>
      core ? leading + tick + core + tick + trailing : leading + trailing,
    )
    .join('\n');
  const next = value.slice(0, start) + wrapped + value.slice(end);

  // One line: keep the code itself selected, so a second click unmarks it.
  if (lines.length === 1 && lines[0].core) {
    const codeStart = start + lines[0].leading.length + 1;
    return {
      value: next,
      start: codeStart,
      end: codeStart + lines[0].core.length,
    };
  }
  return { value: next, start, end: start + wrapped.length };
}

/** A name as code has it, at the caret: with its dots, brackets and what is in them. */
function wordAt(value: string, caret: number): [number, number] | undefined {
  const before = /[\p{L}\p{N}_$.]*$/u.exec(value.slice(0, caret))![0];
  const after = /^[\p{L}\p{N}_$.]*/u.exec(value.slice(caret))![0];
  // A full stop at the end is the sentence's, not the name's.
  const word = (before + after).replace(/\.+$/, '');
  const from = caret - before.length;
  return word && caret <= from + word.length
    ? [from, from + word.length]
    : undefined;
}

const bullet = /^(\s*)- /;
/** How lists pasted from elsewhere begin their lines ("•", "*", "–"). */
const pastedBullet = /^(\s*)[•*–—·▪◦][ \t]+/;

/** A line of a list without its sign ("- " or one pasted from elsewhere). */
export function withoutBullet(line: string) {
  return line.replace(bullet, '$1').replace(pastedBullet, '$1').trim();
}

/**
 * Makes the selected lines a list ("- " at the start of each) or, when they all
 * are one already, plain lines again. Empty lines between them stay empty; the
 * line with only the caret counts even when empty: the list starts there.
 */
export function toggleList(
  value: string,
  start: number,
  end: number,
): InlineCodeEdit {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const next = value.indexOf('\n', Math.max(start, end - 1));
  const to = next < 0 ? value.length : next;
  const lines = value.slice(from, to).split('\n');
  const counts = (line: string) => lines.length === 1 || !!line.trim();
  const remove = lines.every((line) => !counts(line) || bullet.test(line));
  const changed = lines
    .map((line) => {
      if (!counts(line) || (!remove && bullet.test(line))) return line;
      if (remove) return line.replace(bullet, '$1');
      return pastedBullet.test(line)
        ? line.replace(pastedBullet, '$1- ')
        : '- ' + line;
    })
    .join('\n');
  const after = from + changed.length;
  const moved = after - to;
  return {
    value: value.slice(0, from) + changed + value.slice(to),
    // The caret keeps its place in the text; a selection covers the whole lines.
    start: start === end ? Math.max(from, start + moved) : from,
    end: start === end ? Math.max(from, end + moved) : after,
  };
}

/**
 * What Enter does in a list: the next line starts with "- " too, and on an empty
 * item the list ends. Undefined outside a list: a plain new line then.
 */
export function continueList(value: string, caret: number) {
  const from = value.lastIndexOf('\n', caret - 1) + 1;
  const line = value.slice(from, caret);
  const mark = bullet.exec(line)?.[0];
  if (!mark) return undefined;
  const rest = value.slice(caret).split('\n', 1)[0];
  return line === mark && !rest.trim()
    ? { from, insert: '' }
    : { from: caret, insert: '\n' + mark };
}
