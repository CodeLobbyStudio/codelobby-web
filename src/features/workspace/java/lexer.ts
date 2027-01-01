/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
/**
 * A forgiving Java tokenizer for the editor's own analysis (completion, highlighting).
 * Every ">" is its own token, so nested generics like Map<K, List<V>> never turn into a
 * shift operator. Unterminated strings and comments end at the line or file end.
 */
export type TokenKind =
  'ident' | 'keyword' | 'string' | 'char' | 'number' | 'comment' | 'op';

export type Token = {
  kind: TokenKind;
  text: string;
  start: number;
  end: number;
};

export const javaKeywords = new Set([
  'abstract',
  'assert',
  'boolean',
  'break',
  'byte',
  'case',
  'catch',
  'char',
  'class',
  'const',
  'continue',
  'default',
  'do',
  'double',
  'else',
  'enum',
  'extends',
  'final',
  'finally',
  'float',
  'for',
  'goto',
  'if',
  'implements',
  'import',
  'instanceof',
  'int',
  'interface',
  'long',
  'native',
  'new',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'short',
  'static',
  'strictfp',
  'super',
  'switch',
  'synchronized',
  'this',
  'throw',
  'throws',
  'transient',
  'try',
  'void',
  'volatile',
  'while',
  'true',
  'false',
  'null',
]);

export const primitiveTypes = new Set([
  'boolean',
  'byte',
  'char',
  'short',
  'int',
  'long',
  'float',
  'double',
]);

const operators = [
  '>>>=',
  '<<=',
  '...',
  '->',
  '::',
  '++',
  '--',
  '&&',
  '||',
  '==',
  '!=',
  '<=',
  '>=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '<<',
];

const identStart = /[\p{L}_$]/u;
const identPart = /[\p{L}\p{N}_$]/u;

/**
 * What a pattern says about each ASCII character, asked once: code is nearly all ASCII, and a
 * look in a table costs far less per character than the pattern (a non-ASCII one still asks it).
 */
const ascii = (pattern: RegExp) =>
  Uint8Array.from({ length: 128 }, (_, code) =>
    Number(pattern.test(String.fromCharCode(code))),
  );
const startsIdent = ascii(identStart);
const continuesIdent = ascii(identPart);
const isDigit = ascii(/[0-9]/);
const continuesNumber = ascii(/[0-9a-zA-Z_.]/);
/** The first characters of the operators longer than one character. */
const startsOperator = new Set(operators.map((operator) => operator[0]));

/** Whether a "…" or '…' token was closed: a quote after an odd number of backslashes is in the text. */
export function isClosed(text: string) {
  const end = /^(["'])(?:[^\\]|\\[\s\S])*\1$/.exec(text);
  return text.length > 1 && !!end;
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const length = source.length;
  let index = 0;
  while (index < length) {
    const char = source[index]!;
    if (
      char === ' ' ||
      char === '\t' ||
      char === '\n' ||
      char === '\r' ||
      char === '\f'
    ) {
      index++;
      continue;
    }
    const start = index;
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      while (index < length && source[index] !== '\n') index++;
      tokens.push({
        kind: 'comment',
        text: source.slice(start, index),
        start,
        end: index,
      });
      continue;
    }
    if (char === '/' && next === '*') {
      const close = source.indexOf('*/', index + 2);
      index = close < 0 ? length : close + 2;
      tokens.push({
        kind: 'comment',
        text: source.slice(start, index),
        start,
        end: index,
      });
      continue;
    }
    if (char === '"' && source.startsWith('"""', index)) {
      // An escaped quote (\""") does not close a text block.
      let close = index + 3;
      while (close < length && !source.startsWith('"""', close))
        close += source[close] === '\\' ? 2 : 1;
      index = Math.min(length, close + 3);
      tokens.push({
        kind: 'string',
        text: source.slice(start, index),
        start,
        end: index,
      });
      continue;
    }
    if (char === '"' || char === "'") {
      index++;
      while (
        index < length &&
        source[index] !== char &&
        source[index] !== '\n'
      ) {
        index += source[index] === '\\' ? 2 : 1;
      }
      if (source[index] === char) index++;
      tokens.push({
        kind: char === '"' ? 'string' : 'char',
        text: source.slice(start, index),
        start,
        end: index,
      });
      continue;
    }
    const code = source.charCodeAt(index);
    if (
      (code < 128 && isDigit[code]) ||
      (char === '.' && next !== undefined && /[0-9]/.test(next))
    ) {
      index++;
      while (index < length) {
        const current = source[index]!;
        const unit = source.charCodeAt(index);
        if (unit < 128 && continuesNumber[unit]) {
          index++;
        } else if (
          (current === '+' || current === '-') &&
          (/^0[xX]/.test(source.slice(start, index)) ? /[pP]/ : /[eE]/).test(
            source[index - 1]!,
          )
        ) {
          index++;
        } else {
          break;
        }
      }
      tokens.push({
        kind: 'number',
        text: source.slice(start, index),
        start,
        end: index,
      });
      continue;
    }
    if (code < 128 ? startsIdent[code] : identStart.test(char)) {
      index++;
      for (; index < length; index++) {
        const unit = source.charCodeAt(index);
        if (
          !(unit < 128 ? continuesIdent[unit] : identPart.test(source[index]!))
        )
          break;
      }
      const text = source.slice(start, index);
      tokens.push({
        kind: javaKeywords.has(text) ? 'keyword' : 'ident',
        text,
        start,
        end: index,
      });
      continue;
    }
    // ">" is always single: generics close one level at a time.
    const operator =
      char === '>' && next !== '='
        ? '>'
        : startsOperator.has(char)
          ? (operators.find((candidate) =>
              source.startsWith(candidate, index),
            ) ?? char)
          : char;
    index += operator.length;
    tokens.push({ kind: 'op', text: operator, start, end: index });
  }
  return tokens;
}

/** Tokens without comments: what the analysis reads. */
export function codeTokens(tokens: Token[]) {
  return tokens.filter(({ kind }) => kind !== 'comment');
}
