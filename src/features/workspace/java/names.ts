/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { isPrimitive, simpleName, type JType } from './types';

/** Variable names IntelliJ proposes for a type: int → i, List<String> → strings, list. */

const primitiveNames: Record<string, string[]> = {
  int: ['i'],
  long: ['l'],
  short: ['i'],
  byte: ['b'],
  char: ['c'],
  boolean: ['b'],
  double: ['v'],
  float: ['v'],
};

/** The short name IntelliJ gives a boxed value: Integer → i, integer. */
const boxNames: Record<string, string> = {
  Integer: 'i',
  Long: 'l',
  Short: 'i',
  Byte: 'b',
  Character: 'c',
  Boolean: 'b',
  Double: 'v',
  Float: 'v',
};

const abbreviations: Record<string, string[]> = {
  String: ['s', 'string'],
  Object: ['o', 'object'],
};

const containers = new Set([
  'List',
  'ArrayList',
  'LinkedList',
  'Set',
  'HashSet',
  'LinkedHashSet',
  'TreeSet',
  'Collection',
  'Queue',
  'Deque',
  'ArrayDeque',
  'PriorityQueue',
  'Stack',
  'Iterable',
  'SortedSet',
  'NavigableSet',
]);

function words(name: string) {
  return name
    .split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|_/)
    .filter(Boolean);
}

function lowerFirst(text: string) {
  if (/^[A-Z0-9_]+$/.test(text)) return text.toLowerCase();
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function upperFirst(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function plural(name: string) {
  if (/[^aeiou]y$/.test(name)) return name.slice(0, -1) + 'ies';
  if (/(s|x|z|ch|sh)$/.test(name)) return name + 'es';
  return name + 's';
}

/** What one of several is called: words → word, chars → aChar (char is a keyword). */
export function oneOf(name: string): string | undefined {
  const one = singular(name);
  return one && reserved.has(one) ? withArticle(one) : one;
}

/** words → word, entries → entry, boxes → box. Undefined when it is not a plural. */
export function singular(name: string): string | undefined {
  if (/ies$/.test(name) && name.length > 3) return name.slice(0, -3) + 'y';
  if (/(ses|xes|zes|ches|shes)$/.test(name)) return name.slice(0, -2);
  if (/[^s]s$/.test(name) && name.length > 1) return name.slice(0, -1);
  return undefined;
}

/** A keyword can't be a name: boolean → aBoolean, int → anInt. */
function withArticle(name: string) {
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'}${upperFirst(name)}`;
}

/** The names a class name gives, longest first: PriorityQueue → priorityQueue, queue. */
function classNames(name: string): string[] {
  const known = abbreviations[name];
  if (known) return known;
  const parts = words(simpleName(name));
  const result = [lowerFirst(parts.join(''))];
  for (let i = 1; i < parts.length; i++)
    result.push(lowerFirst(parts.slice(i).join('')));
  return result;
}

/** A type's name inside a longer one: String → string, int[] → ints, List<…> → list. */
function partName(type: JType): string {
  if (type.dims > 0) return plural(partName({ ...type, dims: type.dims - 1 }));
  if (isPrimitive(type)) return type.name;
  return lowerFirst(simpleName(type.name));
}

export type NameRole = 'local' | 'param' | 'field' | 'foreach';

function typeNames(type: JType, role: NameRole): string[] {
  if (type.dims > 0) {
    const element = { ...type, dims: type.dims - 1 };
    if (element.dims === 0 && !isPrimitive(element))
      return [plural(classNames(simpleName(element.name)).at(-1)!)];
    return [partName(type)];
  }
  if (isPrimitive(type)) {
    // A field of a primitive type gets an article: anInt, aChar.
    if (role === 'field') return [withArticle(type.name)];
    return primitiveNames[type.name] ?? ['value'];
  }
  const simple = simpleName(type.name);
  const box = boxNames[simple];
  if (box) {
    const full = lowerFirst(simple);
    const named = reserved.has(full) ? withArticle(full) : full;
    return role === 'field' ? [named] : [box, named];
  }
  if (simple === 'String' && role === 'field') return ['string'];
  const element = type.args[0];
  if (containers.has(simple) && element && !element.wildcard) {
    const elementName = partName(element);
    const many = element.dims > 0 ? elementName : plural(elementName);
    const own = classNames(simple);
    if (element.dims > 0) return [many, ...own];
    const combined = `${elementName}${upperFirst(own[own.length - 1]!)}`;
    // List<List<Integer>> → lists, list, listList; List<String> → strings, stringList, list.
    return own.includes(elementName)
      ? [many, ...own, combined]
      : [many, combined, ...own.slice(1), own[0]!].filter(
          (name, index, all) => all.indexOf(name) === index,
        );
  }
  if (
    (simple === 'Map' || simple.endsWith('Map')) &&
    type.args.length === 2 &&
    !type.args[0]!.wildcard &&
    !type.args[1]!.wildcard
  ) {
    const key = partName(type.args[0]!);
    const value = partName(type.args[1]!);
    const own = classNames(simple);
    const last = upperFirst(own[own.length - 1]!);
    return [`${key}${upperFirst(value)}${last}`, `${value}${last}`, ...own];
  }
  if (simple === 'Entry' && type.args.length === 2) {
    const key = partName(type.args[0]!);
    const value = partName(type.args[1]!);
    return [`${key}${upperFirst(value)}Entry`, `${value}Entry`, 'entry'];
  }
  // Iterator<String> → stringIterator, iterator.
  if (
    type.args.length === 1 &&
    element &&
    !element.wildcard &&
    element.dims === 0
  ) {
    const own = classNames(simple);
    return [`${partName(element)}${upperFirst(own[own.length - 1]!)}`, ...own];
  }
  if (/Exception$|Error$|^Throwable$/.test(simple))
    return ['e', 'ex', ...classNames(simple)];
  return classNames(simple);
}

const reserved = new Set([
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
  'var',
]);

/** Name suggestions for a variable of the type, avoiding names already in scope. */
export function suggestNames(
  type: JType,
  taken: Set<string> = new Set(),
  role: NameRole = 'local',
): string[] {
  const names: string[] = [];
  for (const candidate of typeNames(type, role)) {
    let name = reserved.has(candidate) ? withArticle(candidate) : candidate;
    if (taken.has(name)) {
      let index = 1;
      while (taken.has(name + index)) index++;
      name += index;
    }
    if (!names.includes(name)) names.push(name);
  }
  return names;
}
