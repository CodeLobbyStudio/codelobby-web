/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import {
  classAt,
  localsAt,
  typeParamsAt,
  type ClassDecl,
  type FileModel,
} from './analyzer';
import { chainStart, inferChain, Universe, type InferContext } from './infer';
import { analysis } from './complete';
import { simpleName, simpleType } from './types';

/**
 * Semantic highlighting in IntelliJ's manner: method declarations, fields (static ones in
 * italics), enum constants, static calls and type parameters, on top of the syntax colors.
 */

export const tokenTypes = [
  'method',
  'property',
  'enumMember',
  'typeParameter',
  'parameter',
  'variable',
  'class',
  'keyword',
] as const;
export const tokenModifiers = [
  'declaration',
  'static',
  'readonly',
  'unused',
] as const;

type TokenType = (typeof tokenTypes)[number];
type Modifier = (typeof tokenModifiers)[number];

export type SemanticToken = {
  start: number;
  length: number;
  type: TokenType;
  modifiers: Modifier[];
};

/** Files larger than this get declarations only (member resolution is per token). */
const fullAnalysisLimit = 6000;

export function semanticTokens(
  source: string,
  project: FileModel[] = [],
): SemanticToken[] {
  const model = analysis(source);
  const universe = new Universe(model, project);
  const tokens = model.tokens;
  const result: SemanticToken[] = [];
  const declared = new Map<number, SemanticToken>();
  const push = (
    start: number,
    length: number,
    type: TokenType,
    modifiers: Modifier[],
  ) => {
    const token = { start, length, type, modifiers };
    declared.set(start, token);
    result.push(token);
  };
  for (const cls of model.classes) {
    for (const method of cls.declaredMethods) {
      if (method.paramsOpen < 0) continue;
      push(
        method.nameStart,
        method.isConstructor ? simpleName(cls.name).length : method.name.length,
        'method',
        method.isStatic ? ['declaration', 'static'] : ['declaration'],
      );
    }
    for (const field of cls.declaredFields) {
      if (
        cls.kind === 'record' &&
        cls.components.some(({ name }) => name === field.name)
      )
        continue;
      const isConstant = cls.enumConstants.includes(field.name);
      push(
        field.nameStart,
        field.name.length,
        isConstant ? 'enumMember' : 'property',
        [
          'declaration',
          ...(field.isStatic ? ['static' as const] : []),
          ...(field.isFinal && field.isStatic ? ['readonly' as const] : []),
        ],
      );
    }
  }
  if (tokens.length > fullAnalysisLimit)
    return result.sort((a, b) => a.start - b.start);
  // Local variables that are never used are grayed out, as in IntelliJ.
  for (const local of model.locals) {
    if (!['local', 'foreach', 'resource', 'pattern'].includes(local.kind))
      continue;
    const used = tokens.some(
      (token, index) =>
        token.text === local.name &&
        token.start !== local.nameStart &&
        token.start >= local.from &&
        token.start <= local.to &&
        tokens[index - 1]?.text !== '.' &&
        tokens[index - 1]?.text !== '::',
    );
    if (!used)
      push(local.nameStart, local.name.length, 'variable', [
        'declaration',
        'unused',
      ]);
  }
  const memberCache = new Map<string, ReturnType<Universe['members']>>();
  const members = (cls: ClassDecl) => {
    let cached = memberCache.get(cls.name);
    if (!cached) {
      cached = universe.members(
        simpleType(
          cls.name,
          cls.typeParams.map(({ name }) => simpleType(name)),
        ),
        cls.bodyStart + 1,
      );
      memberCache.set(cls.name, cached);
    }
    return cached;
  };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.kind !== 'ident' || declared.has(token.start)) continue;
    const previous = tokens[i - 1]?.text;
    const next = tokens[i + 1]?.text;
    if (previous === '@') continue;
    // A keyword only here: "var" before the name it declares (elsewhere it may be a name itself).
    if (
      token.text === 'var' &&
      previous !== '.' &&
      tokens[i + 1]?.kind === 'ident'
    ) {
      push(token.start, token.text.length, 'keyword', []);
      continue;
    }
    const isCall = next === '(';
    if (previous === '.' && tokens[i - 2]) {
      // Member of a qualifier: resolve the qualifier's type.
      const ctx: InferContext = { model, universe, offset: token.start };
      const start = chainStart(tokens, i - 1);
      if (start >= i - 1) continue;
      const qualifier = inferChain(ctx, start, i - 1);
      if (!qualifier) continue;
      const found = universe.members(qualifier.type, token.start);
      if (isCall) {
        const method = found.methods.find(({ name }) => name === token.text);
        if (method?.isStatic)
          push(token.start, token.text.length, 'method', ['static']);
        continue;
      }
      const field = found.fields.find(({ name }) => name === token.text);
      if (!field) continue;
      const info = universe.resolve(qualifier.type.name, token.start);
      if (
        info?.kind === 'enum' &&
        field.isStatic &&
        simpleName(field.type.name) === simpleName(info.name)
      ) {
        push(token.start, token.text.length, 'enumMember', [
          'static',
          'readonly',
        ]);
      } else {
        push(token.start, token.text.length, 'property', [
          ...(field.isStatic ? ['static' as const] : []),
          ...(field.isStatic && field.isFinal ? ['readonly' as const] : []),
        ]);
      }
      continue;
    }
    if (previous === '.' || previous === '::') continue;
    if (localsAt(model, token.start).some(({ name }) => name === token.text))
      continue;
    if (typeParamsAt(model, token.start).includes(token.text) && !isCall) {
      push(token.start, token.text.length, 'typeParameter', []);
      continue;
    }
    // Unqualified: a field or method of the enclosing classes, or a case label's enum constant.
    for (let cls = classAt(model, token.start); cls; cls = cls.outer) {
      const found = members(cls);
      if (isCall) {
        const method = found.methods.find(({ name }) => name === token.text);
        if (method) {
          if (method.isStatic)
            push(token.start, token.text.length, 'method', ['static']);
          break;
        }
        continue;
      }
      const field = found.fields.find(({ name }) => name === token.text);
      if (field) {
        const isConstant =
          cls.enumConstants.includes(field.name) && field.owner === cls.name;
        push(
          token.start,
          token.text.length,
          isConstant ? 'enumMember' : 'property',
          [
            ...(field.isStatic ? ['static' as const] : []),
            ...(field.isStatic && field.isFinal ? ['readonly' as const] : []),
          ],
        );
        break;
      }
    }
    if (!declared.has(token.start) && previous === 'case') {
      const enumConstant = model.classes.find((cls) =>
        cls.enumConstants.includes(token.text),
      );
      if (enumConstant)
        push(token.start, token.text.length, 'enumMember', [
          'static',
          'readonly',
        ]);
    }
  }
  return result.sort((a, b) => a.start - b.start);
}

/** Encodes tokens for Monaco: line and column deltas, type index and modifier bits. */
export function encodeSemanticTokens(
  source: string,
  tokens: SemanticToken[],
): Uint32Array {
  const lineStarts = [0];
  for (let i = 0; i < source.length; i++)
    if (source[i] === '\n') lineStarts.push(i + 1);
  const data: number[] = [];
  let lastLine = 0;
  let lastChar = 0;
  let line = 0;
  for (const token of tokens) {
    while (line + 1 < lineStarts.length && lineStarts[line + 1]! <= token.start)
      line++;
    const char = token.start - lineStarts[line]!;
    const deltaLine = line - lastLine;
    const deltaChar = deltaLine === 0 ? char - lastChar : char;
    let bits = 0;
    for (const modifier of token.modifiers)
      bits |= 1 << tokenModifiers.indexOf(modifier);
    data.push(
      deltaLine,
      deltaChar,
      token.length,
      tokenTypes.indexOf(token.type),
      bits,
    );
    lastLine = line;
    lastChar = char;
  }
  return new Uint32Array(data);
}
