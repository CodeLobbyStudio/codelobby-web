/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { onceNeeded } from '../../../shared/onceNeeded';
import { jdkNames, jdkSource } from './jdkData';
import { tokenize, type Token } from './lexer';
import {
  mentions,
  readType,
  simpleName,
  simpleType,
  substitute,
  type JType,
} from './types';

export type TypeParam = { name: string; bound?: JType };

export type Param = { type: JType; name: string; varargs?: boolean };

export type MethodInfo = {
  name: string;
  params: Param[];
  returnType: JType;
  typeParams: TypeParam[];
  isStatic: boolean;
  isAbstract: boolean;
  owner: string;
  isDeprecated?: boolean;
  isProtected?: boolean;
  isDefault?: boolean;
  isFinal?: boolean;
  /** Checked and unchecked exceptions in the throws clause. */
  throws?: JType[];
};

export type FieldInfo = {
  name: string;
  type: JType;
  isStatic: boolean;
  isFinal: boolean;
  owner: string;
  isDeprecated?: boolean;
  isProtected?: boolean;
  /** A constant's initializer as written ("0x7fffffff", "2.0 * PI"), shown in completion. */
  value?: string;
};

/** An initializer worth showing for a constant: literals and operators, no calls or new. */
export function constantText(text: string): string | undefined {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat || flat.length > 60) return undefined;
  // A call is not shown, except an empty constructor: new EmptyList<>().
  if (/^new [\w.]+(<[\w.<>, ]*>)?\(\)$/.test(flat)) return flat;
  if (/\bnew\b|[\w$]\s*\(|[{}]/.test(flat)) return undefined;
  return flat;
}

export type ClassKind =
  'class' | 'interface' | 'enum' | 'record' | 'annotation';

export type ClassInfo = {
  /** Simple name, or Outer.Inner for nested types. */
  name: string;
  qualified: string;
  pkg: string;
  kind: ClassKind;
  isAbstract: boolean;
  isFinal: boolean;
  typeParams: TypeParam[];
  supertypes: JType[];
  methods: MethodInfo[];
  fields: FieldInfo[];
  constructors: Param[][];
  isDeprecated?: boolean;
  /** A package-private JDK class: its public members reach subclasses, the type is not offered. */
  isHidden?: boolean;
};

export function readTypeParams(
  tokens: Token[],
  index: number,
): { params: TypeParam[]; next: number } {
  if (tokens[index]?.text !== '<') return { params: [], next: index };
  const params: TypeParam[] = [];
  let i = index + 1;
  while (i < tokens.length && tokens[i]!.text !== '>') {
    const name = tokens[i]!.text;
    i++;
    let bound: JType | undefined;
    if (tokens[i]?.text === 'extends') {
      const parsed = readType(tokens, i + 1);
      if (parsed) {
        bound = parsed.type;
        i = parsed.next;
        while (tokens[i]?.text === '&') {
          const extra = readType(tokens, i + 1);
          if (!extra) break;
          i = extra.next;
        }
      }
    }
    params.push({ name, bound });
    if (tokens[i]?.text === ',') i++;
  }
  return { params, next: i + 1 };
}

export function readParams(
  tokens: Token[],
  index: number,
): { params: Param[]; next: number } {
  const params: Param[] = [];
  let i = index + 1;
  while (i < tokens.length && tokens[i]!.text !== ')') {
    while (tokens[i]?.text === 'final' || tokens[i]?.text === '@') {
      const annotation = tokens[i]!.text === '@';
      i += annotation ? 2 : 1;
      while (annotation && tokens[i]?.text === '.') i += 2;
      // @SuppressWarnings("unchecked") List raw
      if (tokens[i]?.text === '(') {
        while (i < tokens.length && tokens[i]!.text !== ')') i++;
        i++;
      }
    }
    const parsed = readType(tokens, i);
    if (!parsed) break;
    i = parsed.next;
    const varargs = tokens[i - 1]?.text === '...';
    const name =
      tokens[i]?.kind === 'ident' ? tokens[i]!.text : `arg${params.length}`;
    if (tokens[i]?.kind === 'ident') i++;
    // int arr[]: the brackets may stand after the name too.
    while (tokens[i]?.text === '[' && tokens[i + 1]?.text === ']') {
      parsed.type = { ...parsed.type, dims: parsed.type.dims + 1 };
      i += 2;
    }
    params.push(
      varargs
        ? { type: parsed.type, name, varargs }
        : { type: parsed.type, name },
    );
    if (tokens[i]?.text === ',') i++;
  }
  return { params, next: i + 1 };
}

const memberModifiers = new Set([
  'deprecated',
  'protected',
  'static',
  'default',
  'abstract',
  'final',
]);

type Members = Pick<ClassInfo, 'methods' | 'fields' | 'constructors'>;

/**
 * The classes by name. Only their heads are read here: the members of a class (a hundred times more
 * lines in all) are read when the first of them is asked for, and most never are.
 */
function load(source: string) {
  const classes = new Map<string, ClassInfo>();
  const lines = source.split('\n');
  const isHead = (line: string) => line.trim() !== '' && !line.startsWith(' ');
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at]!;
    if (!isHead(line)) continue;
    const tokens = tokenize(line.trim());
    let i = 0;
    const modifiers = new Set<string>();
    while (
      ['public', 'abstract', 'final', 'deprecated', 'hidden'].includes(
        tokens[i]!.text,
      )
    )
      modifiers.add(tokens[i++]!.text);
    const kind = tokens[i++]!.text as ClassKind;
    let qualified = tokens[i++]!.text;
    while (tokens[i]?.text === '.') {
      qualified += '.' + tokens[i + 1]!.text;
      i += 2;
    }
    const typeParams = readTypeParams(tokens, i);
    i = typeParams.next;
    const supertypes: JType[] = [];
    while (i < tokens.length) {
      if (
        tokens[i]!.text === 'extends' ||
        tokens[i]!.text === 'implements' ||
        tokens[i]!.text === ','
      ) {
        const parsed = readType(tokens, i + 1);
        if (!parsed) break;
        supertypes.push(parsed.type);
        i = parsed.next;
      } else {
        i++;
      }
    }
    const parts = qualified.split('.');
    const firstUpper = parts.findIndex((part) => /^[A-Z]/.test(part));
    const name = parts.slice(firstUpper).join('.');
    // Every enum has these, though no source says so.
    if (kind === 'enum')
      supertypes.unshift(simpleType('Enum', [simpleType(name)]));
    const from = at + 1;
    let to = from;
    while (to < lines.length && !isHead(lines[to]!)) to++;
    const members = onceNeeded(() =>
      readMembers(lines.slice(from, to), name, kind),
    );
    const current: ClassInfo = {
      name,
      qualified,
      pkg: parts.slice(0, firstUpper).join('.'),
      kind,
      isAbstract:
        modifiers.has('abstract') ||
        kind === 'interface' ||
        kind === 'annotation',
      isFinal: modifiers.has('final'),
      typeParams: typeParams.params,
      supertypes,
      get methods() {
        return members().methods;
      },
      get fields() {
        return members().fields;
      },
      get constructors() {
        return members().constructors;
      },
      isDeprecated: modifiers.has('deprecated') || undefined,
      isHidden: modifiers.has('hidden') || undefined,
    };
    // The first class of a simple name wins (java.lang and java.util come before others).
    if (!classes.has(current.name)) classes.set(current.name, current);
    else classes.set(current.qualified, current);
  }
  return classes;
}

/** The lines under a class's head: its fields, constructors and methods. */
function readMembers(
  lines: readonly string[],
  owner: string,
  kind: ClassKind,
): Members {
  const members: Members = { methods: [], fields: [], constructors: [] };
  if (kind === 'enum') {
    const made = { typeParams: [], isStatic: true, isAbstract: false, owner };
    members.methods.push(
      {
        ...made,
        name: 'values',
        params: [],
        returnType: simpleType(owner, [], 1),
      },
      {
        ...made,
        name: 'valueOf',
        params: [{ type: simpleType('String'), name: 'name' }],
        returnType: simpleType(owner),
      },
    );
  }
  for (const line of lines) {
    if (!line.trim()) continue;
    const tokens = tokenize(line.trim());
    // A constant's initializer follows " = " (only on field lines, which have no "(").
    const equals = line.indexOf(' = ');
    const value =
      equals > 0 && !line.slice(0, equals).includes('(')
        ? line.slice(equals + 3).trim()
        : undefined;
    if (value !== undefined)
      tokens.splice(tokenize(line.slice(0, equals).trim()).length);
    let i = 0;
    const flags = new Set<string>();
    while (
      tokens[i] &&
      memberModifiers.has(tokens[i]!.text) &&
      tokens.length > i + 1
    )
      flags.add(tokens[i++]!.text);
    const isStatic = flags.has('static');
    if (kind === 'enum' && tokens.length === 1) {
      members.fields.push({
        name: tokens[0]!.text,
        type: simpleType(owner),
        isStatic: true,
        isFinal: true,
        owner,
      });
      continue;
    }
    if (tokens[i]?.text === 'new') {
      members.constructors.push(readParams(tokens, i + 1).params);
      continue;
    }
    const typeParams = readTypeParams(tokens, i);
    i = typeParams.next;
    const type = readType(tokens, i);
    if (!type) continue;
    i = type.next;
    if (!tokens[i]) continue;
    const name = tokens[i]!.text;
    if (tokens[i + 1]?.text === '(') {
      const params = readParams(tokens, i + 1);
      const throws: JType[] = [];
      if (tokens[params.next]?.text === 'throws') {
        let k = params.next + 1;
        for (;;) {
          const thrown = readType(tokens, k);
          if (!thrown) break;
          throws.push(thrown.type);
          k = thrown.next;
          if (tokens[k]?.text !== ',') break;
          k++;
        }
      }
      members.methods.push({
        name,
        params: params.params,
        throws: throws.length ? throws : undefined,
        returnType: type.type,
        typeParams: typeParams.params,
        isStatic,
        isAbstract: flags.has('abstract'),
        owner,
        isDeprecated: flags.has('deprecated') || undefined,
        isProtected: flags.has('protected') || undefined,
        isDefault: flags.has('default') || undefined,
        isFinal: flags.has('final') || undefined,
      });
    } else {
      members.fields.push({
        name,
        type: type.type,
        isStatic,
        isFinal: flags.has('final'),
        owner,
        isDeprecated: flags.has('deprecated') || undefined,
        isProtected: flags.has('protected') || undefined,
        value,
      });
    }
  }
  return members;
}

/** Read when the code is first looked into, not as this file runs: that would hold the page. */
const index = onceNeeded(() => {
  const jdk = load(jdkSource);
  const byQualified = new Map(
    [...jdk.values()].map((info) => [info.qualified, info]),
  );
  const bySimple = new Map<string, ClassInfo>();
  for (const info of jdk.values()) {
    const simple = simpleName(info.name);
    if (!bySimple.has(simple) || bySimple.get(simple)!.isHidden)
      bySimple.set(simple, info);
  }
  return { jdk, byQualified, bySimple };
});

/** A JDK class by simple name ("String", "Map.Entry", "Entry") or qualified name. */
export function jdkClass(name: string): ClassInfo | undefined {
  const { jdk, byQualified, bySimple } = index();
  return (
    jdk.get(name) ??
    byQualified.get(name) ??
    (name.includes('.') ? undefined : bySimple.get(name))
  );
}

/** The JDK classes code can name (package-private ones only lend their members). */
export function jdkClasses(): ClassInfo[] {
  return [...index().jdk.values()].filter(({ isHidden }) => !isHidden);
}

/** Packages the editor knows, for import completion. */
export function jdkPackages(): string[] {
  const named = jdkNames.map(([name]) =>
    name
      .split('.')
      .filter((part) => /^[a-z]/.test(part))
      .join('.'),
  );
  return [
    ...new Set([...[...index().jdk.values()].map(({ pkg }) => pkg), ...named]),
  ].sort();
}

/** The bindings of a class's type parameters for a type use: List<String> → E = String. */
export function bindingsFor(info: { typeParams: TypeParam[] }, type: JType) {
  const bindings = new Map<string, JType>();
  info.typeParams.forEach((param, index) => {
    const arg = type.args[index];
    // Box<?> of class Box<T extends Shape>: a Shape all the same.
    const known =
      arg?.wildcard === 'any' &&
      param.bound &&
      !info.typeParams.some(({ name }) => mentions(param.bound!, name));
    if (arg)
      bindings.set(
        param.name,
        known ? { ...arg, wildcard: 'extends', bound: param.bound } : arg,
      );
  });
  return bindings;
}

export { substitute };
