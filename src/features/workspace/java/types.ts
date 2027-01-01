/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { primitiveTypes, tokenize, type Token } from './lexer';

/**
 * A Java type as the editor understands it: a (simple or qualified) name, type arguments,
 * array dimensions and, inside type arguments, wildcards.
 */
export type JType = {
  name: string;
  args: JType[];
  dims: number;
  wildcard?: 'any' | 'extends' | 'super';
  bound?: JType;
  /** Object put in place of a type that could not be worked out: no reason to call anything wrong. */
  unsure?: true;
};

export const unknownType: JType = { name: '?', args: [], dims: 0 };

export function simpleType(name: string, args: JType[] = [], dims = 0): JType {
  return { name, args, dims };
}

export function isPrimitive(type: JType) {
  return (
    type.dims === 0 && (primitiveTypes.has(type.name) || type.name === 'void')
  );
}

export function isUnknown(type: JType | undefined): boolean {
  return !type || type.name === '?';
}

const boxes: Record<string, string> = {
  int: 'Integer',
  long: 'Long',
  short: 'Short',
  byte: 'Byte',
  char: 'Character',
  boolean: 'Boolean',
  float: 'Float',
  double: 'Double',
  void: 'Void',
};

/** int → Integer: what a primitive becomes as a type argument. */
export function boxed(type: JType): JType {
  return type.dims === 0 && boxes[type.name]
    ? simpleType(boxes[type.name]!)
    : type;
}

/** Integer → int; undefined for what is no box. */
export function unboxed(type: JType): JType | undefined {
  if (type.dims) return undefined;
  const found = Object.entries(boxes).find(
    ([, box]) => box === simpleName(type.name),
  );
  return found && simpleType(found[0]);
}

/** Is the type variable anywhere in the type? */
export function mentions(type: JType, name: string): boolean {
  return (
    type.name === name ||
    (!!type.bound && mentions(type.bound, name)) ||
    type.args.some((arg) => mentions(arg, name))
  );
}

export function elementType(type: JType): JType {
  return { ...type, dims: Math.max(0, type.dims - 1) };
}

/** The simple name: java.util.Map.Entry → Entry. */
export function simpleName(name: string) {
  return name.slice(name.lastIndexOf('.') + 1);
}

/** A type in Java's words, its classes called by their simple names or as `naming` calls them. */
export function typeString(
  type: JType,
  naming: (name: string) => string = simpleName,
): string {
  if (type.wildcard === 'any') return '?';
  if (type.wildcard)
    return `? ${type.wildcard} ${type.bound ? typeString(type.bound, naming) : 'Object'}`;
  const name = naming(type.name);
  const args = type.args.length
    ? `<${type.args.map((arg) => typeString(arg, naming)).join(', ')}>`
    : '';
  return name + args + '[]'.repeat(type.dims);
}

/** Replaces type variables (T, E, K, V…) by their bindings; wildcards become their bound. */
export function substitute(type: JType, bindings: Map<string, JType>): JType {
  if (type.wildcard) {
    if (!type.bound) return type;
    return { ...type, bound: substitute(type.bound, bindings) };
  }
  const bound = type.args.length === 0 ? bindings.get(type.name) : undefined;
  if (bound) {
    const resolved = bound.wildcard
      ? (bound.bound ?? simpleType('Object'))
      : bound;
    return { ...resolved, dims: resolved.dims + type.dims };
  }
  return { ...type, args: type.args.map((arg) => substitute(arg, bindings)) };
}

/** A wildcard argument as the type it stands for: ? extends T → T, ? → Object. */
export function capture(type: JType): JType {
  if (type.wildcard === 'extends' && type.bound) return type.bound;
  if (type.wildcard) return simpleType('Object');
  return type;
}

/**
 * Reads a type from tokens starting at index: primitives, qualified names, generics (with
 * wildcards), arrays and varargs. Returns null when no type starts there.
 */
export function readType(
  tokens: Token[],
  index: number,
): { type: JType; next: number } | null {
  let i = index;
  while (tokens[i]?.text === '@' && tokens[i + 1]?.kind === 'ident') {
    i += 2;
    while (tokens[i]?.text === '.') i += 2;
    if (tokens[i]?.text === '(') i = skipBalanced(tokens, i);
  }
  const first = tokens[i];
  if (!first) return null;
  const primitive =
    first.kind === 'keyword' &&
    (primitiveTypes.has(first.text) || first.text === 'void');
  if (!primitive && first.kind !== 'ident') return null;
  let name = first.text;
  i++;
  let args: JType[] = [];
  if (!primitive) {
    for (;;) {
      if (tokens[i]?.text === '<') {
        const parsed = readTypeArguments(tokens, i);
        if (!parsed) return null;
        args = parsed.args;
        i = parsed.next;
      }
      if (tokens[i]?.text === '.' && tokens[i + 1]?.kind === 'ident') {
        name += '.' + tokens[i + 1]!.text;
        i += 2;
        continue;
      }
      break;
    }
  }
  let dims = 0;
  for (;;) {
    if (tokens[i]?.text === '[' && tokens[i + 1]?.text === ']') {
      dims++;
      i += 2;
    } else if (tokens[i]?.text === '...') {
      dims++;
      i++;
    } else {
      break;
    }
  }
  return { type: { name, args, dims }, next: i };
}

export function readTypeArguments(
  tokens: Token[],
  index: number,
): { args: JType[]; next: number } | null {
  if (tokens[index]?.text !== '<') return null;
  let i = index + 1;
  const args: JType[] = [];
  if (tokens[i]?.text === '>') return { args, next: i + 1 };
  for (;;) {
    if (tokens[i]?.text === '?') {
      const kind = tokens[i + 1]?.text;
      if (kind === 'extends' || kind === 'super') {
        const bound = readType(tokens, i + 2);
        if (!bound) return null;
        args.push({
          name: '?',
          args: [],
          dims: 0,
          wildcard: kind,
          bound: bound.type,
        });
        i = bound.next;
      } else {
        args.push({ name: '?', args: [], dims: 0, wildcard: 'any' });
        i++;
      }
    } else {
      const arg = readType(tokens, i);
      if (!arg) return null;
      args.push(arg.type);
      i = arg.next;
    }
    if (tokens[i]?.text === ',') {
      i++;
      continue;
    }
    if (tokens[i]?.text === '>') return { args, next: i + 1 };
    return null;
  }
}

/** Index just after the bracket that closes the one at index ((, [, { or <). */
export function skipBalanced(tokens: Token[], index: number): number {
  const open = tokens[index]?.text;
  const close =
    open === '(' ? ')' : open === '[' ? ']' : open === '{' ? '}' : '>';
  let depth = 0;
  for (let i = index; i < tokens.length; i++) {
    const text = tokens[i]!.text;
    if (text === open) depth++;
    else if (text === close && --depth === 0) return i + 1;
  }
  return tokens.length;
}

/**
 * When the "<" at index opens type arguments inside an expression (new Map<K, V>(…) or
 * Type<…>::new), the index after its ">"; a comparison otherwise.
 */
export function expressionTypeArgsEnd(
  tokens: Token[],
  index: number,
): number | undefined {
  if (tokens[index]?.text !== '<') return undefined;
  // Map.Entry.<String, Integer>comparingByValue()
  if (tokens[index - 1]?.text === '.') {
    const said = readTypeArguments(tokens, index);
    return said && tokens[said.next]?.kind === 'ident' ? said.next : undefined;
  }
  if (tokens[index - 1]?.kind !== 'ident') return undefined;
  let start = index - 1;
  while (tokens[start - 1]?.text === '.' && tokens[start - 2]?.kind === 'ident')
    start -= 2;
  const parsed = readTypeArguments(tokens, index);
  if (!parsed) return undefined;
  return tokens[start - 1]?.text === 'new' || tokens[parsed.next]?.text === '::'
    ? parsed.next
    : undefined;
}

/** For a ">" at index that closes expression type arguments, the index of its "<". */
export function expressionTypeArgsStart(
  tokens: Token[],
  index: number,
): number | undefined {
  let depth = 0;
  for (let i = index; i >= 0 && i > index - 40; i--) {
    const text = tokens[i]!.text;
    if (text === '>') depth++;
    else if (text === '<' && --depth === 0)
      return expressionTypeArgsEnd(tokens, i) === index + 1 ? i : undefined;
    else if (
      text === '(' ||
      text === ')' ||
      text === ';' ||
      text === '{' ||
      text === '}'
    )
      return undefined;
  }
  return undefined;
}

export function parseType(text: string): JType {
  const tokens = tokenize(text);
  return readType(tokens, 0)?.type ?? unknownType;
}
