/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import type { FileModel } from './analyzer';
import { analysis } from './complete';
import {
  callClose,
  resolveCall,
  splitArguments,
  Universe,
  type InferContext,
} from './infer';
import type { Param } from './jdk';
import type { Token } from './lexer';
import { simpleName } from './types';

/**
 * IntelliJ's inline parameter name hints: "text.substring(beginIndex: 1)". Shown before
 * literal arguments only, and not where the name adds nothing (setters, println, Math…),
 * following IntelliJ's default exclusion list.
 */

export type ParameterHint = { offset: number; name: string };

const excludedMethods = new Set([
  'add',
  'addAll',
  'append',
  'charAt',
  'compare',
  'compareTo',
  'contains',
  'containsKey',
  'endsWith',
  'equals',
  'format',
  'get',
  'getOrDefault',
  'indexOf',
  'lastIndexOf',
  'of',
  'asList',
  'print',
  'printf',
  'println',
  'push',
  'offer',
  'put',
  'remove',
  'requireNonNull',
  'singleton',
  'singletonList',
  'startsWith',
  'valueOf',
  'parseInt',
  'parseLong',
  'parseDouble',
  'join',
  'repeat',
  'pow',
  'max',
  'min',
  'abs',
]);

const excludedOwners = new Set([
  'Math',
  'StrictMath',
  'Objects',
  'PrintStream',
  'Assertions',
  'Assert',
]);

/** Parameter pairs whose names are obvious from the call: (begin, end), (key, value)… */
const obviousPairs: [RegExp, RegExp][] = [
  [/^begin/i, /^end/i],
  [/^start/i, /^end/i],
  [/^from/i, /^to/i],
  [/^min/i, /^max/i],
  [/^first/i, /^(last|second)/i],
  [/^key$/, /^value$/],
  [/^x$/, /^y$/],
  [/^low/i, /^high/i],
];

function isLiteral(tokens: Token[], [from, to]: [number, number]) {
  const first = tokens[from];
  if (!first) return false;
  if (to - from === 1) {
    return (
      first.kind === 'number' ||
      first.kind === 'string' ||
      first.kind === 'char' ||
      ['true', 'false', 'null'].includes(first.text)
    );
  }
  return (
    to - from === 2 &&
    (first.text === '-' || first.text === '+') &&
    tokens[from + 1]?.kind === 'number'
  );
}

function excluded(name: string, owner: string, params: Param[]) {
  if (excludedOwners.has(simpleName(owner))) return true;
  if (
    excludedMethods.has(name) ||
    /^set[A-Z]/.test(name) ||
    /^assert/.test(name)
  )
    return true;
  if (/Exception$|Error$/.test(simpleName(owner)) && name === simpleName(owner))
    return true;
  if (params.length === 2) {
    const [a, b] = params.map(({ name: param }) => param) as [string, string];
    if (obviousPairs.some(([first, second]) => first.test(a) && second.test(b)))
      return true;
  }
  // A single parameter named like the method (setName(name), withSize(size)).
  if (
    params.length === 1 &&
    name.toLowerCase().endsWith(params[0]!.name.toLowerCase())
  )
    return true;
  return false;
}

export function parameterHints(
  source: string,
  project: FileModel[] = [],
): ParameterHint[] {
  const model = analysis(source);
  const tokens = model.tokens;
  if (tokens.length > 8000) return [];
  const universe = new Universe(model, project);
  const declarations = new Set(
    model.classes.flatMap(({ declaredMethods }) =>
      declaredMethods.map(({ paramsOpen }) => paramsOpen),
    ),
  );
  const hints: ParameterHint[] = [];
  for (let open = 1; open < tokens.length; open++) {
    if (tokens[open]!.text !== '(' || declarations.has(open)) continue;
    const callee = tokens[open - 1]!;
    if (callee.kind !== 'ident') continue;
    const close = callClose(tokens, open);
    if (tokens[close]?.text !== ')' || close - open <= 1) continue;
    const args = splitArguments(tokens, open, close);
    if (!args.some((arg) => isLiteral(tokens, arg))) continue;
    let params: Param[] | undefined;
    let owner: string;
    let name = callee.text;
    if (tokens[open - 2]?.text === 'new') {
      const info = universe.resolve(callee.text, callee.start);
      params = info?.constructors.find(
        (candidate) =>
          candidate.length === args.length ||
          (candidate.at(-1)?.varargs && args.length >= candidate.length - 1),
      );
      owner = info?.name ?? callee.text;
      name = simpleName(owner);
    } else {
      const ctx: InferContext = { model, universe, offset: callee.start };
      const call = resolveCall(ctx, open - 1);
      const method = call?.method;
      if (!method) continue;
      const fits =
        method.params.length === args.length ||
        (method.params.at(-1)?.varargs &&
          args.length >= method.params.length - 1);
      if (!fits) continue;
      params = method.params;
      owner = method.declaring.name;
    }
    if (!params?.length || excluded(name, owner, params)) continue;
    args.forEach((arg, index) => {
      const param = params![Math.min(index, params!.length - 1)];
      if (!param || param.name.length < 2 || /^arg\d+$/.test(param.name))
        return;
      if (param.varargs && index > params!.length - 1) return;
      if (isLiteral(tokens, arg))
        hints.push({ offset: tokens[arg[0]]!.start, name: param.name });
    });
  }
  return hints;
}

/**
 * IntelliJ's Code Vision usages: "no usages", "1 usage", "8 usages" at the end of the first
 * line of each class, method and field declaration (the line of its first annotation).
 */
export function usageHints(
  source: string,
  project: FileModel[] = [],
): ParameterHint[] {
  const model = analysis(source);
  const tokens = model.tokens;
  if (tokens.length > 8000) return [];
  const all = [tokens, ...project.map((file) => file.tokens)];
  const hints: ParameterHint[] = [];
  const lineEnd = (offset: number) => {
    const end = source.indexOf('\n', offset);
    const line = source.slice(
      source.lastIndexOf('\n', offset - 1) + 1,
      end < 0 ? source.length : end,
    );
    return (
      (end < 0 ? source.length : end) - (line.length - line.trimEnd().length)
    );
  };
  // Each declaration is looked up by where its name starts: the tokens' places, found once.
  const indexByStart = new Map<number, number>();
  tokens.forEach((token, index) => {
    if (!indexByStart.has(token.start)) indexByStart.set(token.start, index);
  });
  /** Where the declaration starts: its first annotation or modifier line. */
  const declarationStart = (nameStart: number) => {
    let index = indexByStart.get(nameStart) ?? -1;
    while (index > 0) {
      const previous = tokens[index - 1]!;
      if ([';', '{', '}'].includes(previous.text)) break;
      if (previous.text === ')' && tokens[index]?.text !== '@') {
        // annotation arguments: keep walking only inside an annotation
        let depth = 0;
        let j = index - 1;
        for (; j >= 0; j--) {
          if (tokens[j]!.text === ')') depth++;
          else if (tokens[j]!.text === '(' && --depth === 0) break;
        }
        if (tokens[j - 2]?.text !== '@') break;
        index = j - 2;
        continue;
      }
      index--;
    }
    return tokens[index]?.start ?? nameStart;
  };
  // Every name's places in all the files, found in one pass: each declaration then counts
  // only its own name's places, not every token again.
  const places = new Map<string, { list: Token[]; index: number }[]>();
  for (const list of all) {
    list.forEach((token, index) => {
      if (token.kind !== 'ident') return;
      const found = places.get(token.text);
      if (found) found.push({ list, index });
      else places.set(token.text, [{ list, index }]);
    });
  }
  const count = (
    name: string,
    declaration: number,
    isMethod: boolean | undefined,
  ) => {
    let total = 0;
    for (const { list, index } of places.get(name) ?? []) {
      if (list[index]!.start === declaration && list === tokens) continue;
      const call = list[index + 1]?.text === '(';
      if (isMethod === true && !call && list[index - 1]?.text !== '::')
        continue;
      if (isMethod === false && call) continue;
      total++;
    }
    return total;
  };
  const label = (n: number) =>
    n === 0 ? 'no usages' : n === 1 ? '1 usage' : `${n} usages`;
  for (const cls of model.classes) {
    if (cls.name.includes('new ')) continue;
    // A declaration's own constructors are not usages of the class.
    const constructors = cls.declaredMethods.filter(
      ({ isConstructor }) => isConstructor,
    ).length;
    hints.push({
      offset: lineEnd(declarationStart(cls.nameStart)),
      name: label(
        Math.max(
          0,
          count(simpleName(cls.name), cls.nameStart, undefined) - constructors,
        ),
      ),
    });
    for (const method of cls.declaredMethods) {
      if (method.paramsOpen < 0) continue;
      if (method.name === 'main' && method.isStatic) continue;
      const uses = method.isConstructor
        ? tokens.filter(
            (t, k) => t.text === method.name && tokens[k - 1]?.text === 'new',
          ).length
        : count(method.name, method.nameStart, true);
      hints.push({
        offset: lineEnd(declarationStart(method.nameStart)),
        name: label(uses),
      });
    }
    for (const field of cls.declaredFields) {
      if (
        cls.kind === 'record' &&
        cls.components.some(({ name }) => name === field.name)
      )
        continue;
      hints.push({
        offset: lineEnd(declarationStart(field.nameStart)),
        name: label(count(field.name, field.nameStart, false)),
      });
    }
  }
  // One hint per line (several fields declared on one line share it).
  const seen = new Set<number>();
  return hints.filter(({ offset }) => !seen.has(offset) && seen.add(offset));
}
