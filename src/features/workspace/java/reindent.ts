/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { tokenize, type Token } from './lexer';

/*
 * The line indents IntelliJ gives Java code with its default style („Auto-Indent Lines”): 4
 * spaces a block, 8 for what goes on from the line before, parameters of a declaration under the
 * first one. Only the blanks at the start of lines change: never the code, a text block or a
 * comment at the very first column. Code half written keeps an order too: nothing here expects a
 * bracket or a semicolon to come.
 */

/** Words before "(" after which a statement of its own follows, in braces or without them. */
const headers = new Set(['if', 'for', 'while', 'switch', 'synchronized']);

/** What begins a line that goes on with an operation: brackets opened in it count from its start. */
const operation = /^(?:[-+*/%&|^?:<>=]|[<>=!]=|&&|\|\|)$/;

/** First words of a statement that cannot be a declaration with parameters. */
const noDeclaration = new Set([
  'return',
  'throw',
  'new',
  'assert',
  'yield',
  'break',
  'continue',
  'super',
  'this',
]);

/**
 * The code with its lines indented anew. `unit`: how many columns one level is (4 in IntelliJ).
 * Returns the wanted blanks at the start of each line, undefined for a line left as it is.
 */
export function lineIndents(source: string, unit = 4): (number | undefined)[] {
  const lines = source.split('\n');
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const wanted: (number | undefined)[] = lines.map((line) =>
    line.trim() ? undefined : 0,
  );
  const lineAt = (position: number) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (starts[middle]! <= position) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  const own = (line: number) => /^[ \t]*/.exec(lines[line]!)![0].length;

  const all = tokenize(source);
  const code: Token[] = [];
  /** The comments standing right before each token of the code. */
  const before: Token[][] = [];
  let waiting: Token[] = [];
  for (const token of all) {
    if (token.kind === 'comment') {
      waiting.push(token);
      continue;
    }
    code.push(token);
    before.push(waiting);
    waiting = [];
    // A text block's own lines are its value: none of them is moved, nor a blank one emptied.
    if (token.kind === 'string' && token.text.startsWith('"""'))
      for (
        let line = lineAt(token.start) + 1;
        line <= lineAt(token.end - 1);
        line++
      )
        wanted[line] = undefined;
  }
  const lineOf = code.map(({ start }) => lineAt(start));
  const first = (index: number) =>
    code[index]!.start === starts[lineOf[index]!]! + own(lineOf[index]!);

  /** How far in a line stands: as decided, or as it is. */
  const indentOf = (line: number) => wanted[line] ?? own(line);
  /** The column of a token once its line has its new indent. */
  const columnOf = (index: number) => {
    const line = lineOf[index]!;
    return code[index]!.start - starts[line]! - own(line) + indentOf(line);
  };

  function placeComment(comment: Token, indent: number) {
    const line = lineAt(comment.start);
    if (comment.start !== starts[line]! + own(line)) return;
    // A line put aside with "//" at the first column stays there.
    if (comment.text.startsWith('//') && own(line) === 0) {
      wanted[line] = 0;
      return;
    }
    const moved = indent - own(line);
    wanted[line] = indent;
    for (let next = line + 1; next <= lineAt(comment.end - 1); next++) {
      const text = lines[next]!.trim();
      wanted[next] = !text
        ? 0
        : text.startsWith('*')
          ? indent + 1
          : Math.max(0, own(next) + moved);
    }
  }

  /** The token at its place, with the comments before it (elsewhere than it, before a "}"). */
  function place(index: number, indent: number, comments = indent) {
    if (index >= code.length) return;
    for (const comment of before[index]!) placeComment(comment, comments);
    if (first(index)) wanted[lineOf[index]!] = indent;
  }

  let at = 0;
  const text = (index = at) => code[index]?.text;
  const kind = (index = at) => code[index]?.kind;
  /** The first token of each line. */
  const begins = new Map<number, number>();
  lineOf.forEach((line, index) => {
    if (!begins.has(line)) begins.set(line, index);
  });
  const lineIndent = (index: number) => indentOf(lineOf[index]!);

  /** From "(" or "[" to the one closing it; what stands in it, `inner` in. */
  function brackets(inner: number, close: number, parts: boolean) {
    at++;
    let began = at;
    while (at < code.length) {
      const token = text();
      if (token === ')' || token === ']') {
        place(at, close, inner);
        at++;
        return;
      }
      // Not closed: whatever comes is no longer in it.
      if (token === '}' || (token === ';' && !parts)) return;
      began = valuePart(inner, began);
    }
  }

  /**
   * One token among values divided by commas. A value that begins a line has its further lines
   * further in. Returns where the value now read began.
   */
  function valuePart(inner: number, began: number) {
    const divides = text() === ',' || text() === ';';
    expressionToken(
      at === began || divides || !first(began) ? inner : inner + 2 * unit,
    );
    return divides ? at : began;
  }

  /**
   * The brackets at `at`: what is broken over lines in them goes on from the line they open in. `parts`: they may hold semicolons (a loop's, the files of a try). `goesOn`: how far in the
   * expression they are in goes on.
   */
  function openBrackets(aligned = false, parts = false, goesOn?: number) {
    const begin = begins.get(lineOf[at]!)!;
    const indent =
      goesOn !== undefined && operation.test(text(begin)!)
        ? Math.min(lineIndent(at), goesOn - 2 * unit)
        : lineIndent(at);
    const next = at + 1;
    const inner =
      aligned && next < code.length && lineOf[next] === lineOf[at]
        ? columnOf(next)
        : indent + 2 * unit;
    brackets(inner, indent, parts);
  }

  /** One token of an expression, or all that stands in the brackets it opens. */
  function expressionToken(indent: number) {
    place(at, indent);
    const token = text();
    if (token === '(' || token === '[') {
      openBrackets(false, false, indent);
      return;
    }
    if (token === '{') {
      arrayValues();
      return;
    }
    if (token === '->' && text(at + 1) === '{') {
      at++;
      place(at, indent);
      block(lineIndent(at));
      return;
    }
    if (token === 'switch' && text(at + 1) === '(') {
      const base = lineIndent(at);
      at++;
      openBrackets();
      if (text() === '{') {
        place(at, base);
        switchBlock(base);
      }
      return;
    }
    if (token === 'new') {
      at++;
      // The type, with its own <…>, then its arguments and perhaps the body of a class.
      while (
        at < code.length &&
        (kind() === 'ident' ||
          kind() === 'keyword' ||
          /^[.<>,?&@]$/.test(text()!))
      ) {
        place(at, indent);
        at++;
      }
      if (text() === '(') {
        place(at, indent);
        openBrackets();
        if (text() === '{') {
          place(at, lineIndent(at));
          classBody(lineIndent(at));
        }
      }
      return;
    }
    at++;
  }

  function arrayValues() {
    const indent = lineIndent(at);
    at++;
    let began = at;
    while (at < code.length) {
      if (text() === '}') {
        place(at, indent, indent + 2 * unit);
        at++;
        return;
      }
      if (text() === ';') return;
      began = valuePart(indent + 2 * unit, began);
    }
  }

  function block(base: number) {
    at++;
    while (at < code.length) {
      if (text() === '}') {
        place(at, base, base + unit);
        at++;
        return;
      }
      statement(base + unit);
    }
  }

  function classBody(base: number) {
    block(base);
  }

  function enumBody(base: number) {
    at++;
    // The constants, up to ";" or the end.
    while (at < code.length && text() !== ';' && text() !== '}') {
      if (text() === '{') {
        place(at, base + unit);
        classBody(lineIndent(at));
      } else expressionToken(base + unit);
    }
    if (text() === ';') {
      place(at, base + unit);
      at++;
    }
    at--;
    block(base);
  }

  function switchBlock(base: number) {
    at++;
    /** After „case 1:” a comment before the next label still belongs to what that one rules. */
    let ruled = base + unit;
    while (at < code.length) {
      const token = text();
      if (token === '}') {
        place(at, base, ruled);
        at++;
        return;
      }
      if (token !== 'case' && token !== 'default') {
        // With „break” or „return” the label's part is over: a comment after it is the next one's.
        const over = token === 'break' || token === 'return';
        ruled = base + (over ? unit : 2 * unit);
        statement(base + 2 * unit);
        continue;
      }
      place(at, base + unit, ruled);
      at++;
      while (at < code.length && !['->', ':', '{', '}', ';'].includes(text()!))
        expressionToken(base + 3 * unit);
      if (text() === '->') {
        at++;
        if (text() === '{') {
          place(at, base + unit);
          block(base + unit);
        } else body(base + unit);
      } else if (text() === ':') {
        ruled = base + 2 * unit;
        at++;
        if (text() === '{') {
          place(at, base + unit);
          block(base + unit);
        }
      }
    }
  }

  /** What an if, a loop or an else rules: a block, or one statement a level in. */
  function body(base: number) {
    if (at >= code.length || text() === '}') return;
    if (text() === '{') {
      place(at, base);
      block(base);
    } else
      statement(at > 0 && lineOf[at] === lineOf[at - 1] ? base : base + unit);
  }

  /** `@Test`, `@Size(max = 3)`: what is annotated is no line going on from it. */
  function annotations(indent: number) {
    while (text() === '@' && text(at + 1) !== 'interface') {
      place(at, indent);
      at += 2;
      while (text() === '.') at += 2;
      if (text() === '(') openBrackets();
    }
  }

  function statement(indent: number) {
    const start = at;
    annotations(indent);
    place(at, indent);
    const token = text();
    if (token === undefined) return;
    if (token === ';' || token === ')' || token === ']') {
      at++;
      return;
    }
    if (token === '{') {
      block(first(at) ? indent : lineIndent(at));
      return;
    }
    if (token === 'if') {
      header(indent);
      body(indent);
      if (text() !== 'else') return;
      place(at, indent);
      at++;
      if (text() === 'if' && lineOf[at] === lineOf[at - 1]) statement(indent);
      else body(indent);
      return;
    }
    if (token === 'else') {
      at++;
      body(indent);
      return;
    }
    if (token === 'do') {
      at++;
      body(indent);
      if (text() !== 'while') return;
      place(at, indent);
      header(indent);
      if (text() === ';') at++;
      return;
    }
    if (token === 'switch' && text(at + 1) === '(') {
      at++;
      openBrackets();
      if (text() === '{') {
        place(at, indent);
        switchBlock(indent);
      }
      return;
    }
    if (headers.has(token) && text(at + 1) === '(') {
      header(indent);
      body(indent);
      return;
    }
    if (['try', 'catch', 'finally'].includes(token)) {
      at++;
      if (text() === '(') openBrackets(token !== 'finally', true);
      if (text() === '{') {
        place(at, indent);
        block(indent);
      }
      return;
    }
    // A label: what it names stands under it.
    if (kind() === 'ident' && text(at + 1) === ':') {
      at += 2;
      return;
    }
    plain(indent, start);
  }

  /** `if (…)`, `for (…)`: the word and its brackets. */
  function header(indent: number) {
    // The three parts of a loop stand one under another; „for (x : list)” has none.
    let aligned = text() === 'for';
    for (let index = at + 1; aligned && index < code.length; index++) {
      if (text(index) === ';') break;
      if (text(index) === ':' || text(index) === '{') aligned = false;
    }
    at++;
    if (text() !== '(') return;
    place(at, indent + 2 * unit);
    openBrackets(aligned, true);
  }

  /** Everything else: a declaration with its body, or an expression up to its semicolon. */
  function plain(indent: number, start: number) {
    let goesOn = indent + 2 * unit;
    /** Where a value given with "=" begins: beginning a line, its further lines are further in. */
    let value = -1;
    let declares = !noDeclaration.has(text()!);
    let assigned = false;
    let kindOf = '';
    let begun = false;
    while (at < code.length) {
      const token = text()!;
      if (token === ';') {
        place(at, goesOn);
        at++;
        return;
      }
      if (token === '}') return;
      if (token === '=') value = at + 1;
      if (at === value + 1 && value > 0 && first(value)) goesOn += 2 * unit;
      if (token === ',') {
        value = -1;
        goesOn = indent + 2 * unit;
      }
      if (token === '=' || token === '->') assigned = true;
      if (
        !assigned &&
        !kindOf &&
        (token === 'class' ||
          token === 'interface' ||
          token === 'enum' ||
          (token === 'record' && kind(at + 1) === 'ident')) &&
        text(at - 1) !== '.'
      )
        kindOf = token;
      if (token === '{' && !assigned && text(at - 1) !== ']') {
        place(at, indent);
        if (kindOf === 'enum') enumBody(indent);
        else classBody(indent);
        return;
      }
      if (token === '(' && !assigned && declares) {
        // `int count(`, `Point(`, `record Point(`: a name after a type, or alone with a body.
        const type = at - 2 >= start ? code[at - 2] : undefined;
        const named = kind(at - 1) === 'ident';
        const typed =
          type !== undefined &&
          (type.kind === 'ident' ||
            type.kind === 'keyword' ||
            type.text === '>' ||
            type.text === ']');
        if (begun) place(at, goesOn);
        declares = false;
        openBrackets(named && (typed || constructorAhead()));
        begun = true;
        continue;
      }
      if (begun) expressionToken(goesOn);
      else expressionToken(indent);
      begun = true;
    }
  }

  /** Whether the brackets at `at` are followed by a body: `Point(int x) {`. */
  function constructorAhead() {
    let depth = 0;
    for (let index = at; index < code.length; index++) {
      const token = text(index);
      if (token === '(') depth++;
      if (token === ')' && --depth === 0)
        return text(index + 1) === '{' || text(index + 1) === 'throws';
      if (token === ';' || token === '{') return false;
    }
    return false;
  }

  while (at < code.length) {
    const from = at;
    if (text() === '}') {
      place(at, 0);
      at++;
    } else statement(0);
    if (at === from) at++;
  }
  for (const comment of waiting) placeComment(comment, 0);
  return wanted;
}

/** The code itself with those indents: what `lineIndents` says, applied (with spaces). */
export function reindented(source: string, unit = 4) {
  const wanted = lineIndents(source, unit);
  return source
    .split('\n')
    .map((line, index) => {
      const indent = wanted[index];
      return indent === undefined
        ? line
        : (' '.repeat(indent) + line.trimStart()).replace(/^\s+$/, '');
    })
    .join('\n');
}
