/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import {
  analyze,
  classAt,
  localsAt,
  methodAt,
  typeParamsAt,
  type ClassDecl,
  type FileModel,
  type MethodDecl,
  type FieldDecl,
} from './analyzer';
import {
  jdkClass,
  jdkClasses,
  jdkPackages,
  type ClassInfo,
  type MethodInfo,
  type Param,
} from './jdk';
import { jdkNames } from './jdkData';
import {
  chainStart,
  expectedArgumentType,
  inferChain,
  iteratedType,
  localType,
  openerClose,
  resolveCall,
  Universe,
  type InferContext,
  type Inferred,
  type ResolvedField,
  type ResolvedMethod,
} from './infer';
import { tokenize, type Token } from './lexer';
import { suggestNames, singular } from './names';
import {
  esc,
  liveTemplates,
  postfixTemplates,
  type TemplateScope,
  type TemplateVariable,
} from './templates';
import {
  boxed,
  isPrimitive,
  readType,
  simpleName,
  simpleType,
  substitute,
  typeString,
  type JType,
} from './types';
import { bindingsFor } from './jdk';

export type CompletionKind =
  | 'keyword'
  | 'class'
  | 'abstractClass'
  | 'interface'
  | 'enum'
  | 'record'
  | 'annotation'
  | 'method'
  | 'constructor'
  | 'field'
  | 'constant'
  | 'enumMember'
  | 'variable'
  | 'parameter'
  | 'typeParameter'
  | 'package'
  | 'template'
  | 'postfix'
  | 'override'
  | 'implement'
  | 'name';

export type Completion = {
  label: string;
  /** Gray text right after the label: parameters or type parameters. */
  tail?: string;
  /** Right-aligned text: the type, package or template description. */
  type?: string;
  kind: CompletionKind;
  insert: string;
  snippet?: boolean;
  /** Offset where the replaced text starts; the identifier at the cursor by default. */
  from?: number;
  filter?: string;
  /** Ranking among items that match the typed text equally well; lower first. */
  group: number;
  bold?: boolean;
  /** Qualified names to import with the item. */
  imports?: string[];
  documentation?: string;
  /** Show parameter info after inserting a call. */
  parameterHints?: boolean;
  /** Static members are shown in italics. */
  isStatic?: boolean;
  /** A method returning void: last where the code needs a value (IntelliJ's PreferNonVoid). */
  isVoid?: boolean;
  /** IntelliJ's explicit priority: first among the items that match as well (higher first). */
  priority?: number;
  /** Shorter names are lifted only within the same group (after new: fitting classes first). */
  liftGroup?: number;
  /** Other text the item changes (a postfix template removes its expression). */
  extraEdits?: TextEdit[];
};

export type ContextKind =
  | 'none'
  | 'member'
  | 'methodReference'
  | 'new'
  | 'annotation'
  | 'import'
  | 'type'
  | 'classBody'
  | 'statement'
  | 'expression'
  | 'topLevel'
  | 'name'
  | 'afterExpression'
  | 'case';

export type TextEdit = { from: number; to: number; text: string };

export type CompletionResult = {
  /** In IntelliJ's order: how well the text matches, then the kind of item, then the name. */
  items: (Completion & { edits?: TextEdit[]; rank: number })[];
  prefix: string;
  prefixStart: number;
  /** End of the identifier at the cursor: Tab replaces up to here. */
  wordEnd: number;
  context: ContextKind;
  /** False when the engine could not tell what the code at the cursor refers to. */
  understood: boolean;
};

const identPart = /[\p{L}\p{N}_$]/u;

const primitiveKeywords = [
  'boolean',
  'byte',
  'char',
  'double',
  'float',
  'int',
  'long',
  'short',
];

const accessModifiers = ['public', 'protected', 'private'];

const modifierWords = new Set([
  'public',
  'protected',
  'private',
  'static',
  'final',
  'abstract',
  'native',
  'synchronized',
  'transient',
  'volatile',
  'strictfp',
  'default',
  'sealed',
  'non-sealed',
]);

/** Keywords and the text IntelliJ inserts for them (a space, parentheses, braces…). */
function keywordInsert(
  keyword: string,
  source: string,
  wordEnd: number,
  voidMethod: boolean,
  member = false,
): { insert: string; snippet?: boolean } {
  if (['extends', 'implements', 'throws', 'permits'].includes(keyword))
    return { insert: keyword + ' ' };
  const spaceFollows = source[wordEnd] === ' ';
  // A modifier of a member (synchronized) only takes a space; a primitive type takes nothing,
  // the name follows (IntelliJ inserts "int", not "int ").
  if (
    member &&
    keyword !== 'void' &&
    keyword !== 'class' &&
    keyword !== 'interface'
  )
    return primitiveKeywords.includes(keyword)
      ? { insert: keyword }
      : { insert: spaceFollows ? keyword : keyword + ' ' };
  if (primitiveKeywords.includes(keyword) || keyword === 'var')
    return { insert: keyword };
  switch (keyword) {
    case 'if':
    case 'while':
    case 'for':
    case 'switch':
    case 'synchronized':
    case 'catch':
      return source[wordEnd] === '(' || source.startsWith(' (', wordEnd)
        ? { insert: keyword }
        : { insert: `${keyword} ($0)`, snippet: true };
    case 'try':
    case 'finally':
      return { insert: `${keyword} {\n\t$0\n}`, snippet: true };
    case 'do':
      return { insert: 'do {\n\t$0\n}', snippet: true };
    case 'return':
      return voidMethod
        ? { insert: 'return;' }
        : { insert: spaceFollows ? 'return' : 'return ' };
    case 'break':
    case 'continue':
      return { insert: source[wordEnd] === ';' ? keyword : `${keyword};` };
    case 'this':
    case 'super':
    case 'null':
    case 'true':
    case 'false':
    case 'default':
      return { insert: keyword };
    default:
      return { insert: spaceFollows ? keyword : keyword + ' ' };
  }
}

function isWordStart(name: string, index: number) {
  if (index === 0) return true;
  const char = name[index]!;
  const before = name[index - 1]!;
  return (
    (/[A-Z]/.test(char) && !/[A-Z]/.test(before)) ||
    (/[A-Z]/.test(char) &&
      /[A-Z]/.test(before) &&
      /[a-z]/.test(name[index + 1] ?? '')) ||
    // After a separator: "_", ".", a space, "@", "<"… (not the "-" of non-sealed).
    (/[A-Za-z]/.test(char) && /[_. @<(,[]/.test(before)) ||
    (/[0-9]/.test(char) && !/[0-9]/.test(before))
  );
}

/**
 * Whether pattern[p…] matches name[n…] going on letter by letter or jumping to word starts,
 * as the fewest word starts skipped on the way (IntelliJ prefers "ps" in "public String"
 * over "public List<String>"); Infinity when it does not match.
 */
function humpCost(pattern: string, name: string, p: number, n: number): number {
  if (p === pattern.length) return 0;
  if (n >= name.length) return Infinity;
  // An uppercase letter in the pattern matches only an uppercase letter.
  const upper = /[A-Z]/.test(pattern[p]!);
  const fits = (char: string) =>
    upper ? char === pattern[p] : char.toLowerCase() === pattern[p];
  let best = fits(name[n]!) ? humpCost(pattern, name, p + 1, n + 1) : Infinity;
  let skipped = 0;
  for (let next = n + 1; next < name.length && skipped < best; next++) {
    if (!isWordStart(name, next)) continue;
    if (fits(name[next]!))
      best = Math.min(best, skipped + humpCost(pattern, name, p + 1, next + 1));
    skipped++;
  }
  return best;
}

/**
 * How well the typed text matches a name, as IntelliJ ranks it (lower is better), or
 * undefined when it does not match. The first letter's case must match at the start of a
 * name ("i" offers if and int, not Integer); "Map" also finds HashMap at a word start, and a
 * lowercase pattern finds names that merely contain it (size and toString for "i"), except
 * in an ALL_CAPS constant.
 */
export function matchRank(
  prefix: string,
  name: string,
  anywhere = true,
  isType = false,
): number | undefined {
  if (!prefix) return 1;
  if (name[0] === prefix[0]) {
    if (name === prefix) return 0;
    if (name.toLowerCase().startsWith(prefix.toLowerCase())) return 1;
    const cost = humpCost(prefix, name, 1, 1);
    if (cost < Infinity) return 2 + Math.min(cost, 9) * 0.01;
  }
  // In the middle IntelliJ takes the first place the text matches: at a word start ("s" in
  // toString), at the very end ("s" in counts), or inside a word ("a" in deleteCharAt).
  const constant = /^[A-Z0-9_$]+$/.test(name) && /[a-z]/.test(prefix[0]!);
  if (constant) return undefined;
  const substring =
    anywhere && /[a-z_$]/.test(prefix[0]!)
      ? name.toLowerCase().indexOf(prefix.toLowerCase(), 1)
      : -1;
  const exact = isType || /[A-Z]/.test(prefix[0]!);
  const first = exact ? prefix[0]! : prefix[0]!.toLowerCase();
  for (let start = 1; start < name.length; start++) {
    if (substring > 0 && start === substring && !isWordStart(name, start))
      return start + prefix.length === name.length ? 3.5 : 4;
    // The letter first: it rules nearly every place out, and a word start costs more to tell.
    if (
      (exact ? name[start] : name[start]!.toLowerCase()) === first &&
      isWordStart(name, start)
    ) {
      const cost = humpCost(prefix, name, 1, start + 1);
      if (cost < Infinity) return 3 + Math.min(cost, 9) * 0.01;
    }
  }
  return substring > 0 ? 4 : undefined;
}

export function matchesPrefix(prefix: string, name: string): boolean {
  return matchRank(prefix, name) !== undefined;
}

/** The edit that imports a class, sorted among the existing imports; none when visible. */
export function importEditFor(
  model: FileModel,
  qualified: string,
): TextEdit | undefined {
  const pkg = qualified.slice(0, qualified.lastIndexOf('.'));
  if (pkg === 'java.lang' || pkg === (model.packageName ?? ''))
    return undefined;
  const imports = model.imports.filter(({ isStatic }) => !isStatic);
  if (
    imports.some(({ name, isWildcard }) =>
      isWildcard ? name === pkg : name === qualified,
    )
  )
    return undefined;
  if (imports.length) {
    const after = [...imports]
      .reverse()
      .find(({ name, isWildcard }) => !isWildcard && name < qualified);
    if (after)
      return { from: after.end, to: after.end, text: `\nimport ${qualified};` };
    const first = imports[0]!;
    return {
      from: first.start,
      to: first.start,
      text: `import ${qualified};\n`,
    };
  }
  if (model.packageEnd !== undefined) {
    return {
      from: model.packageEnd,
      to: model.packageEnd,
      text: `\n\nimport ${qualified};`,
    };
  }
  return { from: 0, to: 0, text: `import ${qualified};\n\n` };
}

const analyses = new Map<string, FileModel>();

/** The analysis of a source, cached for the last few versions (one per keystroke). */
export function analysis(source: string): FileModel {
  const cached = analyses.get(source);
  if (cached) return cached;
  const model = analyze(source);
  analyses.set(source, model);
  if (analyses.size > 8) analyses.delete(analyses.keys().next().value!);
  return model;
}

function methodTail(params: Param[]) {
  return `(${params.map(({ type, name, varargs }) => `${paramType(type, varargs)} ${name}`).join(', ')})`;
}

/** A parameter as written in a signature: int index, String... parts. */
export function paramText({ type, name, varargs }: Param) {
  return `${paramType(type, varargs)} ${name}`;
}

function paramType(type: JType, varargs?: boolean) {
  return varargs
    ? typeString({ ...type, dims: type.dims - 1 }) + '...'
    : typeString(type);
}

function classKind(info: ClassInfo): CompletionKind {
  if (info.kind === 'interface') return 'interface';
  if (info.kind === 'enum') return 'enum';
  if (info.kind === 'record') return 'record';
  if (info.kind === 'annotation') return 'annotation';
  return info.isAbstract ? 'abstractClass' : 'class';
}

function typeParamsTail(info: ClassInfo) {
  return info.typeParams.length
    ? `<${info.typeParams.map(({ name }) => name).join(', ')}>`
    : undefined;
}

/** The value a type defaults to in a generated method body. */
function defaultValue(type: JType) {
  if (type.dims > 0) return 'null';
  if (type.name === 'boolean') return 'false';
  if (type.name === 'char') return "'\\0'";
  if (['int', 'long', 'short', 'byte'].includes(type.name)) return '0';
  if (type.name === 'double' || type.name === 'float')
    return '0' + (type.name === 'float' ? 'f' : '.0');
  return 'null';
}

let jdkEntryCache: ClassEntry[] | undefined;

/** The JDK classes the editor knows (with members) and the rest of java.base by name. */
/** Preview APIs of JDK 21, which IntelliJ ranks with the deprecated ones. */
function isPreviewApi(qualified: string) {
  return /^java\.lang\.foreign\.|^java\.lang\.ScopedValue\b|^java\.util\.concurrent\.StructuredTaskScope\b/.test(
    qualified,
  );
}

function jdkEntries(): ClassEntry[] {
  if (jdkEntryCache) return jdkEntryCache;
  const entries: ClassEntry[] = jdkClasses().map((info) => ({
    simple: simpleName(info.name),
    qualified: info.qualified,
    pkg: info.pkg,
    info,
    kind: classKind(info),
    own: false,
    nested: info.name.includes('.'),
  }));
  const known = new Set(entries.map(({ qualified }) => qualified));
  for (const [qualified, kind, noConstructor] of jdkNames) {
    if (known.has(qualified)) continue;
    // The package ends before the first capitalized name: java.util.Formatter.BigDecimalLayoutForm.
    const parts = qualified.split('.');
    const first = parts.findIndex((part) => /^[A-Z]/.test(part));
    const pkgParts = first > 0 ? first : parts.length - 1;
    entries.push({
      simple: simpleName(qualified),
      qualified,
      pkg: parts.slice(0, pkgParts).join('.'),
      kind,
      own: false,
      nested: parts.length - pkgParts > 1,
      noConstructor: noConstructor === 1,
    });
  }
  jdkEntryCache = entries;
  return entries;
}

type ClassEntry = {
  simple: string;
  qualified: string;
  pkg: string;
  info?: ClassInfo;
  kind: CompletionKind;
  own: boolean;
  /** A member class (Map.Entry): written with its outer class's name. */
  nested?: boolean;
  /** A class known by name only that new cannot create (no public constructor). */
  noConstructor?: boolean;
};

/** IntelliJ's kinds of items (PreferByKindWeigher), in its order. */
const Kind = {
  probableKeyword: 0,
  expectedVariable: 1,
  variable: 2,
  normal: 3,
  basicChain: 3.5,
  collectionFactory: 3.6,
  expectedTypeMethod: 3.7,
  verySuitableClass: 4,
  suitableClass: 5,
  improbableKeyword: 9,
} as const;

/** How close a declaration is to the cursor (IntelliJ's proximity and most-used weighers). */
const Near = {
  local: 0,
  own: 1,
  inherited: 2,
  objectCommon: 3,
  keyword: 4,
  objectRare: 5,
  deprecated: 6,
  last: 7,
} as const;

const unboxedNames: Record<string, string> = {
  Integer: 'int',
  Long: 'long',
  Double: 'double',
  Float: 'float',
  Short: 'short',
  Byte: 'byte',
  Character: 'char',
  Boolean: 'boolean',
};

/** Primitive widening: byte → short → int → long → float → double, char → int. */
function widens(from: string, to: string) {
  if (from === to) return true;
  if (from === 'boolean' || to === 'boolean' || to === 'char') return false;
  const order = ['byte', 'short', 'int', 'long', 'float', 'double'];
  if (from === 'char') return order.indexOf(to) >= order.indexOf('int');
  return order.indexOf(from) >= 0 && order.indexOf(from) < order.indexOf(to);
}

/** The implementation IntelliJ suggests constructing for a collection interface. */
const defaultImplementations: Record<string, string> = {
  List: 'ArrayList',
  Collection: 'ArrayList',
  Iterable: 'ArrayList',
  Set: 'HashSet',
  Map: 'HashMap',
  Deque: 'ArrayDeque',
  Queue: 'ArrayDeque',
};

/** Packages of other JDK modules, so that imports can be completed down to them. */
const otherModulePackages = [
  'java.applet',
  'java.awt',
  'java.beans',
  'java.rmi',
  'java.sql',
  'java.net.http',
  'java.util.logging',
  'java.util.prefs',
];

const commonObjectMethods = new Set([
  'clone',
  'equals',
  'hashCode',
  'toString',
]);
const popularLangClasses = new Set([
  'String',
  'Class',
  'System',
  'Runnable',
  'Exception',
  'Throwable',
  'RuntimeException',
]);
const popularUtilClasses = new Set(['ArrayList', 'HashMap', 'HashSet']);

class Engine {
  readonly model: FileModel;
  readonly tokens: Token[];
  readonly universe: Universe;
  readonly ctx: InferContext;
  prefix = '';
  prefixStart: number;
  wordEnd: number;
  k = 0;
  items: (Completion & { edits?: TextEdit[]; rank: number })[] = [];
  context: ContextKind = 'none';
  understood = true;
  expected?: JType;
  /** The code at the cursor needs a value (not a statement or a void lambda's body). */
  valueContext = false;
  /** The name at the cursor is called as a whole statement (foo.bar() ;). */
  statementCall = false;
  /** The name the value goes to: the declared variable or the parameter. */
  expectedName?: string;
  /** Every type an overloaded call takes here (println: int, String, Object…). */
  expectedAlternatives: JType[] = [];
  /** The argument expectedType() was about: its call's "(" and its place. */
  expectedAt?: { open: number; argIndex: number };
  private classEntries?: ClassEntry[];

  constructor(
    readonly source: string,
    readonly offset: number,
    project: FileModel[],
  ) {
    this.model = analysis(source);
    this.tokens = this.model.tokens;
    this.universe = new Universe(this.model, project);
    this.ctx = { model: this.model, universe: this.universe, offset };
    let start = offset;
    while (start > 0 && identPart.test(source[start - 1]!)) start--;
    let end = offset;
    while (end < source.length && identPart.test(source[end]!)) end++;
    this.prefixStart = start;
    this.wordEnd = end;
    this.prefix = source.slice(start, offset);
  }

  text(i: number) {
    return this.tokens[i]?.text;
  }

  /**
   * The items in IntelliJ's order. Exact matches come first; where the code needs a value,
   * void methods go last; then names matching from the start before those matching in the
   * middle (at a word start, at the end, inside a word); then each item's weight (kind,
   * expected type, recursion, proximity); then the name, then the order items were found in
   * (a class declares overloads). Finally a shorter name is lifted to just below a longer
   * one it begins ("Runtime" below "RuntimeException"). Live templates follow the code items
   * when one of those matches from the start, and precede them otherwise.
   */
  result(): CompletionResult {
    const seen = new Set<string>();
    const unique = this.items.filter((item) => {
      if (item.kind === 'template' && !this.prefix) return false;
      const key = `${item.kind}:${item.label}:${item.tail ?? ''}:${item.from ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const name = (item: Completion) => item.filter ?? item.label;
    const partition = (item: (typeof unique)[number]) =>
      item.rank === 0
        ? 0
        : (this.valueContext && item.isVoid ? 2 : 0) +
          (item.rank >= 3 ? 1 : 0) +
          1;
    type Entry = { item: (typeof unique)[number]; order: number; part: number };
    const arrange = (list: typeof unique): Entry[] => {
      const sorted = list
        .map((item, order) => ({ item, order, part: partition(item) }))
        .sort(
          (a, b) =>
            a.part - b.part ||
            (b.item.priority ?? 0) - (a.item.priority ?? 0) ||
            a.item.rank - b.item.rank ||
            a.item.group - b.item.group ||
            name(a.item)
              .toLowerCase()
              .localeCompare(name(b.item).toLowerCase()) ||
            (a.item.tail ?? '').length - (b.item.tail ?? '').length ||
            (a.item.tail ?? '')
              .toLowerCase()
              .localeCompare((b.item.tail ?? '').toLowerCase()) ||
            a.order - b.order,
        );
      // IntelliJ's liftShorter: after an item come the shorter names it starts with.
      const byName = new Map<string, Entry[]>();
      for (const entry of [...sorted].sort(
        (a, b) => a.item.group - b.item.group || a.order - b.order,
      )) {
        const same = byName.get(name(entry.item));
        if (same) same.push(entry);
        else byName.set(name(entry.item), [entry]);
      }
      const done = new Set<Entry>();
      const lifted: Entry[] = [];
      for (const entry of sorted) {
        if (!done.has(entry)) {
          done.add(entry);
          lifted.push(entry);
        }
        const full = name(entry.item);
        for (let length = 1; length < full.length; length++) {
          for (const shorter of byName.get(full.slice(0, length)) ?? []) {
            if (
              done.has(shorter) ||
              shorter.part !== entry.part ||
              (shorter.item.liftGroup ?? 0) !== (entry.item.liftGroup ?? 0)
            )
              continue;
            done.add(shorter);
            lifted.push(shorter);
          }
        }
      }
      return lifted;
    };
    const isTemplate = (item: Completion) =>
      item.kind === 'template' || item.kind === 'postfix';
    const code = arrange(unique.filter((item) => !isTemplate(item)));
    const templates = arrange(unique.filter(isTemplate));
    const exact = templates.filter(({ item }) => item.rank === 0);
    const other = templates.filter(({ item }) => item.rank !== 0);
    const codeFirst = code.some(({ item }) => item.rank < 3);
    const items = [
      ...exact,
      ...(codeFirst ? [...code, ...other] : [...other, ...code]),
    ].map(({ item }) => item);
    return {
      items,
      prefix: this.prefix,
      prefixStart: this.prefixStart,
      wordEnd: this.wordEnd,
      context: this.context,
      understood: this.understood,
    };
  }

  add(item: Completion, filterName = item.filter ?? item.label) {
    // Only members and variables also match in the middle of their name ("i" finds size()),
    // as in IntelliJ; keywords, templates and classes match from a word start.
    const anywhere = [
      'method',
      'field',
      'constant',
      'enumMember',
      'variable',
      'parameter',
      'package',
      'override',
      'implement',
    ].includes(item.kind);
    const isType = [
      'class',
      'abstractClass',
      'interface',
      'enum',
      'record',
      'annotation',
    ].includes(item.kind);
    // A type is found in the middle of its name only by its capital: "Map" finds HashMap.
    let rank = matchRank(this.prefix, filterName, anywhere, isType);
    // In an import IntelliJ also finds the text inside a name whatever its case.
    if (
      rank === undefined &&
      this.context === 'import' &&
      isType &&
      /^[A-Z]/.test(this.prefix)
    ) {
      const at = filterName.toLowerCase().indexOf(this.prefix.toLowerCase(), 1);
      if (at > 0)
        rank = at + this.prefix.length === filterName.length ? 3.5 : 4;
    }
    if (rank === undefined) return;
    const edits = [
      ...(item.extraEdits ?? []),
      ...(item.imports?.flatMap((name) => this.importEdit(name) ?? []) ?? []),
    ];
    this.items.push(
      edits.length ? { ...item, edits, rank } : { ...item, rank },
    );
  }

  /** Whether the cursor is inside a comment, string or character literal. */
  insideLiteral() {
    for (const token of this.model.allTokens) {
      if (token.start >= this.offset) break;
      if (token.kind === 'comment') {
        const closed = token.text.startsWith('/*')
          ? token.text.length > 3 && token.text.endsWith('*/')
          : false;
        if (this.offset < token.end || (this.offset === token.end && !closed))
          return true;
      } else if (token.kind === 'string' || token.kind === 'char') {
        const quote = token.text.startsWith('"""') ? '"""' : token.text[0]!;
        const closed =
          token.text.length >= quote.length * 2 && token.text.endsWith(quote);
        if (this.offset < token.end || (this.offset === token.end && !closed))
          return true;
      }
    }
    return false;
  }

  run(): CompletionResult {
    if (this.insideLiteral() || /^[0-9]/.test(this.prefix))
      return this.result();
    this.k = this.tokens.findIndex((token) => token.start >= this.prefixStart);
    if (this.k < 0) this.k = this.tokens.length;
    const prev = this.text(this.k - 1);
    if (this.importContext()) return this.result();
    if (prev === '@') {
      this.annotations();
      return this.result();
    }
    if (prev === '.' && this.k >= 2) {
      this.memberAccess();
      return this.result();
    }
    if (prev === '::') {
      this.methodReference();
      return this.result();
    }
    if (prev === 'new') {
      this.afterNew();
      return this.result();
    }
    if (this.headerKeywords()) return this.result();
    if (this.typeContext()) return this.result();
    if (this.parameterType()) return this.result();
    if (this.namePosition()) return this.result();
    if (this.caseLabel()) return this.result();
    const cls = classAt(this.model, this.offset);
    if (!cls) {
      this.topLevel();
      return this.result();
    }
    const method = this.enclosingCode(cls);
    if (!method) {
      this.classBody(cls);
      return this.result();
    }
    this.code(cls);
    return this.result();
  }

  // ---------------------------------------------------------------- imports

  importEdit(qualified: string): TextEdit | undefined {
    return importEditFor(this.model, qualified);
  }

  /** A class name as code can write it here: simple when visible or importable, else qualified. */
  classReference(entry: ClassEntry): { text: string; imports?: string[] } {
    if (entry.own) return this.ownReference(entry);
    const clash =
      this.model.imports.some(
        ({ name, isWildcard, isStatic }) =>
          !isStatic &&
          !isWildcard &&
          simpleName(name) === entry.simple &&
          name !== entry.qualified,
      ) ||
      this.universe
        .ownClasses()
        .some((cls) => simpleName(cls.name) === entry.simple);
    if (entry.nested) {
      const path = entry.qualified.slice(entry.pkg.length + 1);
      const outer = `${entry.pkg}.${path.split('.')[0]}`;
      if (this.importedExactly(entry.qualified)) return { text: entry.simple };
      return {
        text: path,
        imports: entry.pkg === 'java.lang' ? undefined : [outer],
      };
    }
    if (clash) return { text: entry.qualified };
    return {
      text: entry.simple,
      imports: entry.pkg === 'java.lang' ? undefined : [entry.qualified],
    };
  }

  /** The same for a class of the project: Lista.Wezel from outside of Lista, another package's one with its import. */
  ownReference({ simple, info, pkg }: ClassEntry): {
    text: string;
    imports?: string[];
  } {
    const seen = this.universe.seen(simple, this.offset);
    if (!info || seen === info || info.name.includes('new '))
      return { text: simple };
    // Of the default package nothing can be imported.
    if (!pkg || pkg === (this.model.packageName ?? ''))
      return { text: info.name };
    if (seen && !info.name.includes('.')) return { text: info.qualified };
    return {
      text: info.name,
      imports: [`${pkg}.${info.name.split('.')[0]}`],
    };
  }

  /** The class a type's name means, as code here can write it. */
  nameHere(name: string): { text: string; imports?: string[] } {
    const simple = simpleName(name);
    if (
      isPrimitive(simpleType(name)) ||
      this.universe.typeVariable(name, this.offset)
    )
      return { text: simple };
    const info = this.universe.resolve(name, this.offset);
    if (!info) return { text: simple };
    const own = this.universe.ownClasses().includes(info as ClassDecl);
    return this.classReference({
      simple: simpleName(info.name),
      qualified: info.qualified,
      pkg: info.pkg,
      info,
      kind: classKind(info),
      own,
      nested: info.name.includes('.'),
    });
  }

  /** A type as code here can write it: Map.Entry<String, Integer>, not Entry<…>. */
  written(type: JType, varargs?: boolean) {
    const text = typeString(
      varargs ? { ...type, dims: type.dims - 1 } : type,
      (name) => this.nameHere(name).text,
    );
    return varargs ? text + '...' : text;
  }

  /** The same for the templates. */
  readonly writing = {
    write: (type: JType) => this.written(type),
    imports: (type: JType) => this.importsOf(type),
  };

  /** The imports the types written that way need. */
  importsOf(...types: JType[]) {
    const imports = new Set<string>();
    const visit = (type: JType) => {
      if (type.wildcard !== 'any' && !type.wildcard)
        this.nameHere(type.name).imports?.forEach((name) => imports.add(name));
      type.args.forEach(visit);
      if (type.bound) visit(type.bound);
    };
    types.forEach(visit);
    return imports.size ? [...imports] : undefined;
  }

  importContext() {
    // The statement the cursor is in starts with import or package.
    let i = this.k - 1;
    while (i >= 0 && ![';', '{', '}'].includes(this.text(i)!)) i--;
    const first = this.text(i + 1);
    if (first !== 'import' && first !== 'package') return false;
    if (i + 1 >= this.k) return false;
    this.context = 'import';
    if (first === 'package') return true;
    let j = i + 2;
    const isStatic = this.text(j) === 'static';
    if (isStatic) j++;
    let qualifier = '';
    for (; j < this.k; j++) qualifier += this.text(j);
    qualifier = qualifier.replace(/\.$/, '');
    const from =
      this.tokens[isStatic ? i + 3 : i + 2]?.start ?? this.prefixStart;
    if (!qualifier) {
      const roots = new Set(
        this.universe
          .ownClasses()
          .map(({ pkg }) => pkg)
          .filter((pkg) => pkg && pkg !== this.model.packageName)
          .map((pkg) => pkg.split('.')[0]!),
      );
      for (const root of roots.add('java'))
        this.add({ label: root, kind: 'package', insert: root, group: 0 });
      if (!isStatic && this.prefix) {
        for (const entry of this.allClasses().filter(({ own }) => !own)) {
          this.add(
            {
              label: entry.simple,
              type: entry.pkg,
              kind: entry.kind,
              insert: entry.qualified,
              group: 2,
              from,
              filter: entry.simple,
            },
            entry.simple,
          );
        }
      }
      return true;
    }
    // Subpackages ("concurrent."), then *, then the package's classes (popular first).
    const packages = [
      ...jdkPackages(),
      ...otherModulePackages,
      // The project's own, but for this file's.
      ...new Set(
        this.universe
          .ownClasses()
          .map(({ pkg }) => pkg)
          .filter((pkg) => pkg && pkg !== this.model.packageName),
      ),
    ];
    const sub = new Set<string>();
    for (const pkg of packages) {
      if (pkg.startsWith(qualifier + '.'))
        sub.add(pkg.slice(qualifier.length + 1).split('.')[0]!);
    }
    for (const name of sub)
      this.add(
        {
          label: `${name}.`,
          kind: 'package',
          insert: `${name}.`,
          group: 0,
          filter: name,
        },
        name,
      );
    if (packages.includes(qualifier)) {
      this.add({
        label: '*',
        kind: 'keyword',
        insert: '*;',
        group: 0.5,
        filter: '*',
      });
      for (const entry of this.allClasses()) {
        if (
          entry.pkg === qualifier &&
          !entry.nested &&
          !(entry.own && entry.info?.name.includes('.'))
        ) {
          this.add({
            label: entry.simple,
            tail: entry.info ? typeParamsTail(entry.info) : undefined,
            kind: entry.kind,
            insert: entry.simple,
            group: 1 + this.classProximity(entry) * 0.01,
            type: entry.pkg,
            filter: entry.simple,
          });
        }
      }
    }
    const owner = jdkClass(qualifier);
    if (owner && isStatic) {
      this.add({
        label: '*',
        kind: 'keyword',
        insert: '*;',
        group: 3,
        filter: '*',
      });
      const members = this.universe.members(simpleType(owner.name));
      for (const field of members.fields.filter(({ isStatic: s }) => s)) {
        this.add({
          label: field.name,
          type: typeString(field.type),
          kind: 'constant',
          insert: field.name,
          group: 1,
          isStatic: true,
        });
      }
      for (const name of new Set(
        members.methods.filter(({ isStatic: s }) => s).map(({ name: n }) => n),
      )) {
        this.add({
          label: name,
          kind: 'method',
          insert: name,
          group: 1,
          isStatic: true,
        });
      }
    }
    return true;
  }

  // ---------------------------------------------------------------- classes

  allClasses(): ClassEntry[] {
    if (this.classEntries) return this.classEntries;
    const own: ClassEntry[] = this.universe.ownClasses().map((cls) => ({
      simple: simpleName(cls.name),
      qualified: cls.qualified,
      pkg: cls.pkg,
      info: cls,
      kind: classKind(cls),
      own: true,
    }));
    const shadowed = new Set(own.map(({ simple }) => simple));
    this.classEntries = [
      ...own,
      ...jdkEntries().filter(
        ({ simple, info }) => !info || !shadowed.has(simple),
      ),
    ];
    return this.classEntries;
  }

  /**
   * How near a class is, as IntelliJ ranks them: own classes, the popular java.lang ones
   * (String, System…), the rest of java.lang, Object, then imported classes (ArrayList,
   * HashMap and HashSet first), then the rest: java.lang.*, java.util.*, others. Deprecated
   * classes go last.
   */
  /** A single-type import of exactly this class. */
  importedExactly(qualified: string) {
    return this.model.imports.some(
      ({ name, isWildcard, isStatic }) =>
        !isStatic && !isWildcard && name === qualified,
    );
  }

  /** The class can be named without an import: own, java.lang, imported or same package. */
  inScope(entry: ClassEntry) {
    if (entry.own) return true;
    if (this.importedExactly(entry.qualified)) return true;
    if (entry.nested || isPreviewApi(entry.qualified)) return false;
    return (
      entry.pkg === 'java.lang' ||
      entry.pkg === (this.model.packageName ?? '') ||
      this.model.imports.some(
        ({ name, isWildcard, isStatic }) =>
          !isStatic && isWildcard && name === entry.pkg,
      )
    );
  }

  classProximity(entry: ClassEntry) {
    let near: number;
    const deprecated =
      !!entry.info?.isDeprecated || isPreviewApi(entry.qualified);
    if (entry.own) near = 0;
    else if (entry.nested)
      near = this.importedExactly(entry.qualified) ? 6 : 12;
    else if (entry.pkg === 'java.lang')
      near = popularLangClasses.has(entry.simple)
        ? 1
        : entry.simple === 'Object'
          ? 3
          : 2;
    else if (
      this.model.imports.some(
        ({ name, isWildcard, isStatic }) =>
          !isStatic &&
          (isWildcard ? name === entry.pkg : name === entry.qualified),
      ) ||
      entry.pkg === (this.model.packageName ?? '')
    )
      near =
        entry.pkg === 'java.util'
          ? popularUtilClasses.has(entry.simple)
            ? 4
            : 5
          : 6;
    else if (entry.pkg === 'java.util')
      near = popularUtilClasses.has(entry.simple) ? 7 : 7.5;
    else if (entry.pkg.startsWith('java.lang.')) near = 8;
    else if (entry.pkg.startsWith('java.util.')) near = 9;
    else if (entry.pkg.startsWith('java.')) near = 10;
    else if (entry.pkg.startsWith('javax.')) near = 11;
    else near = 12;
    return deprecated ? near + 20 : near;
  }

  /**
   * After "@": every annotation type, imported or not; first those that fit what follows
   * (@Override on a method), matched anywhere in the name whatever the case.
   */
  annotations() {
    this.context = 'annotation';
    const target = this.annotatedElement();
    const targets: Record<string, string[]> = {
      Override: ['method'],
      SafeVarargs: ['method', 'constructor'],
      FunctionalInterface: ['type'],
      Serial: ['method', 'field'],
      Documented: ['annotation'],
      Inherited: ['annotation'],
      Retention: ['annotation'],
      Target: ['annotation'],
      Repeatable: ['annotation'],
      Native: ['field'],
    };
    // An uppercase letter matches anywhere whatever the case; a lowercase one, as usual.
    const typed = /^[a-z]/.test(this.prefix)
      ? undefined
      : this.prefix.toLowerCase();
    for (const entry of this.allClasses()) {
      if (entry.kind !== 'annotation' || entry.nested) continue;
      const fits =
        !entry.qualified.startsWith('java.') ||
        !targets[entry.simple] ||
        targets[entry.simple]!.includes(target);
      if (typed === undefined) continue;
      const at = entry.simple.toLowerCase().indexOf(typed);
      if (typed && at < 0) continue;
      const reference = this.classReference(entry);
      this.items.push({
        label: entry.simple,
        type: entry.pkg || undefined,
        kind: entry.kind,
        insert: reference.text,
        imports: reference.imports,
        edits: reference.imports?.flatMap(
          (name) => this.importEdit(name) ?? [],
        ),
        group: (fits ? 0 : 1) + this.classProximity(entry) * 0.01,
        filter: entry.simple,
        rank:
          entry.simple === this.prefix
            ? 0
            : at === 0
              ? 1
              : at + typed.length === entry.simple.length
                ? 3.5
                : 4,
      });
    }
    // @interface declares an annotation type.
    const cls = classAt(this.model, this.offset);
    if (!cls || !this.enclosingCode(cls)) this.addKeyword('interface', 2);
  }

  /** What an annotation at the cursor applies to: a method, a field, a type… */
  annotatedElement(): string {
    let j = this.tokens.findIndex((token) => token.start >= this.wordEnd);
    if (j < 0) return 'method';
    // Skip further annotations and modifiers.
    for (;;) {
      if (this.text(j) === '@' && this.tokens[j + 1]?.kind === 'ident') {
        j += 2;
        if (this.text(j) === '(') j = this.openerOfParenForward(j);
        continue;
      }
      if (modifierWords.has(this.text(j) ?? '')) {
        j++;
        continue;
      }
      break;
    }
    const text = this.text(j);
    if (
      text === 'class' ||
      text === 'interface' ||
      text === 'enum' ||
      text === 'record'
    )
      return 'type';
    if (text === '@') return 'annotation';
    const type = readType(this.tokens, j);
    if (!type) return 'method';
    if (this.text(type.next) === '(') return 'constructor';
    if (this.tokens[type.next]?.kind === 'ident')
      return this.text(type.next + 1) === '(' ? 'method' : 'field';
    return 'method';
  }

  /** The index after the ")" that closes the "(" at index. */
  openerOfParenForward(open: number) {
    let depth = 0;
    for (let j = open; j < this.tokens.length; j++) {
      const text = this.text(j);
      if (text === '(') depth++;
      else if (text === ')' && --depth === 0) return j + 1;
    }
    return this.tokens.length;
  }

  addClass(entry: ClassEntry, group: number, extra: Partial<Completion> = {}) {
    if (!this.prefix && !this.inScope(entry)) return;
    const reference = this.classReference(entry);
    this.add(
      {
        label: entry.simple,
        tail: entry.info ? typeParamsTail(entry.info) : undefined,
        type: entry.nested
          ? entry.qualified.slice(0, -entry.simple.length - 1)
          : entry.pkg || undefined,
        kind: entry.kind,
        insert: reference.text,
        imports: reference.imports,
        group: group + this.classProximity(entry) * 0.01,
        filter: entry.simple,
        ...extra,
      },
      entry.simple,
    );
  }

  addTypes(group: number, filter: (entry: ClassEntry) => boolean = () => true) {
    for (const entry of this.allClasses())
      if (filter(entry)) this.addClass(entry, group);
    for (const name of typeParamsAt(this.model, this.offset)) {
      this.add({
        label: name,
        kind: 'typeParameter',
        insert: name,
        group: group - 0.5,
      });
    }
  }

  isSubclassOf(entry: ClassEntry, ancestor: string) {
    if (!entry.info)
      return /Exception$|Error$/.test(entry.simple) && ancestor === 'Throwable';
    return !!this.universe.asSuper(
      simpleType(entry.info.name),
      ancestor,
      this.offset,
    );
  }

  // ---------------------------------------------------------------- member access

  qualifierTarget(end: number) {
    const start = chainStart(this.tokens, end);
    if (start >= end) return undefined;
    return { start, inferred: inferChain(this.ctx, start, end) };
  }

  memberAccess() {
    this.context = 'member';
    const dot = this.k - 1;
    const target = this.qualifierTarget(dot);
    if (!target) {
      this.understood = false;
      return;
    }
    const { start, inferred } = target;
    if (!inferred) {
      this.packageMembers(start, dot);
      return;
    }
    const cls = classAt(this.model, this.offset);
    this.valueContext =
      !this.startsStatement(start) ||
      (this.text(start - 1) === '->' && !this.isVoidLambda(start - 1));
    if (this.valueContext && this.nextToken()?.text !== '.')
      this.expected = this.expectedType(start - 1);
    const first = this.text(start);
    const viaThis = first === 'this' && start === dot - 1;
    this.statementCall =
      this.startsStatement(start) &&
      !this.isLambdaBody(start) &&
      this.nextToken()?.text !== '.';
    const viaSuper = first === 'super' && start === dot - 1;
    if (inferred.kind === 'type') {
      this.staticMembers(inferred.info, cls);
    } else {
      this.instanceMembers(inferred.type, cls, viaThis || viaSuper);
      this.streamChains(inferred.type, start, dot);
    }
    this.postfix(start, dot, inferred);
  }

  packageMembers(start: number, dot: number) {
    let qualifier = '';
    for (let i = start; i < dot; i++) qualifier += this.text(i);
    const packages = jdkPackages();
    if (
      !packages.some(
        (pkg) => pkg === qualifier || pkg.startsWith(qualifier + '.'),
      )
    ) {
      this.understood = false;
      return;
    }
    const sub = new Set<string>();
    for (const pkg of packages) {
      if (pkg.startsWith(qualifier + '.'))
        sub.add(pkg.slice(qualifier.length + 1).split('.')[0]!);
    }
    for (const name of sub)
      this.add({ label: name, kind: 'package', insert: name, group: 0 });
    for (const entry of this.allClasses()) {
      if (entry.pkg === qualifier && !entry.simple.includes('.')) {
        this.add({
          label: entry.simple,
          kind: entry.kind,
          insert: entry.simple,
          group: 1,
          tail: entry.info && typeParamsTail(entry.info),
        });
      }
    }
  }

  visible(owner: string, isPrivate: boolean, cls: ClassDecl | undefined) {
    if (!isPrivate) return true;
    const top = (name: string) => name.split('.')[0];
    return !!cls && top(cls.name) === top(owner);
  }

  /**
   * One number for IntelliJ's weighers after the match (lower first): the kind of item, how
   * its type fits the expected one, statics (after a class name: methods, then fields, then
   * the rest), recursion (the method being written goes last), names ending like the expected
   * one (`int maxValue = ` prefers …Value), then proximity.
   */
  weight(
    kind: number,
    expected: number,
    proximity: number,
    options: { statics?: number; recursive?: boolean; name?: string } = {},
  ) {
    const similar = options.name ? this.endingMatch(options.name) : 0;
    return (
      kind * 10000 +
      expected * 1000 +
      (options.statics ?? 0) * 200 +
      (options.recursive ? 100 : 0) +
      (3 - Math.min(similar, 3)) * 20 +
      proximity
    );
  }

  /** How many words at the end of name match the expected name's (IntelliJ's PreferSimilarlyEnding). */
  endingMatch(name: string) {
    if (!this.expectedName) return 0;
    const words = (text: string) =>
      text
        .replace(/[0-9]+$/, '')
        .split(/(?<=[a-z0-9])(?=[A-Z])|_/)
        .filter(Boolean)
        .map((word) => word.toLowerCase());
    const mine = words(name);
    const wanted = words(this.expectedName);
    let count = 0;
    for (let i = 0; i < Math.min(mine.length, wanted.length); i++) {
      const word = mine[mine.length - 1 - i]!;
      const other = wanted[wanted.length - 1 - i]!;
      if (word === other || word.endsWith(other) || other.endsWith(word))
        count = i + 1;
      else break;
    }
    return count;
  }

  /** IntelliJ's PreferExpected: 0 when the type fits the expected one, 2 otherwise. */
  expectedMatch(type: JType | undefined) {
    if (!this.expected || !type) return 2;
    if (type.name === 'void' && type.dims === 0)
      return this.expected.name === 'void' ? 0 : 2;
    if (this.expected.name === 'void') return 2;
    return this.expectedTypes().some((expected) =>
      this.assignable(type, expected),
    )
      ? 0
      : 2;
  }

  /** The expected type, or all of an overloaded call's. */
  expectedTypes(): JType[] {
    if (!this.expected) return [];
    return this.expectedAlternatives.length > 1
      ? this.expectedAlternatives
      : [this.expected];
  }

  /** A variable whose type fits the expected one (Object fits anything, so it does not count). */
  variableKind(type: JType | undefined) {
    return !!type &&
      this.expectedTypes().some(
        (expected) =>
          !(expected.name === 'Object' && expected.dims === 0) &&
          this.assignable(type, expected),
      )
      ? Kind.expectedVariable
      : Kind.variable;
  }

  /** Own members first, then inherited, then java.lang.Object's: equals and the like, then wait and the like. */
  memberProximity(
    member: { name: string; declaring: ClassInfo; isDeprecated?: boolean },
    owner: string,
  ) {
    if (member.isDeprecated) return Near.deprecated;
    if (member.declaring.name === 'Object')
      return commonObjectMethods.has(member.name)
        ? Near.objectCommon
        : Near.objectRare;
    return simpleName(member.declaring.name) === simpleName(owner)
      ? Near.own
      : Near.inherited;
  }

  memberWeight(
    member: {
      name: string;
      declaring: ClassInfo;
      isStatic: boolean;
      isDeprecated?: boolean;
    },
    type: JType,
    owner: string,
    field: boolean,
    options: { statics?: number; recursive?: boolean } = {},
  ) {
    const kind =
      field && !member.isStatic ? this.variableKind(type) : Kind.normal;
    return this.weight(
      kind,
      this.expectedMatch(type),
      this.memberProximity(member, owner),
      { ...options, name: member.name },
    );
  }

  /** IntelliJ bolds members declared in the qualifier's own class. */
  isOwnMember(declaring: ClassInfo, receiver: string) {
    if (declaring.name === 'Object' || declaring.name === 'array')
      return receiver === 'Object';
    return simpleName(declaring.name) === simpleName(receiver);
  }

  addMethod(
    method: ResolvedMethod,
    group: number,
    extra: Partial<Completion> = {},
  ) {
    const callFollows = this.source[this.wordEnd] === '(';
    const isVoid =
      method.returnType.name === 'void' && method.returnType.dims === 0;
    // A void method called as a whole statement gets its ";" (list.clear();).
    const semicolon =
      isVoid && this.statementCall && this.source[this.wordEnd] !== ';'
        ? ';'
        : '';
    const insert = callFollows
      ? method.name
      : method.params.length
        ? `${method.name}($0)${semicolon}`
        : `${method.name}()${semicolon}`;
    this.add(
      {
        label: method.name,
        tail: methodTail(method.params),
        type: typeString(method.returnType),
        kind: 'method',
        insert,
        snippet: !callFollows && (method.params.length > 0 || !!semicolon),
        parameterHints: method.params.length > 0,
        group,
        isStatic: method.isStatic,
        isVoid:
          method.returnType.name === 'void' && method.returnType.dims === 0,
        filter: method.name,
        ...extra,
      },
      method.name,
    );
  }

  addField(
    field:
      | ResolvedField
      | {
          name: string;
          type: JType;
          isStatic: boolean;
          isFinal: boolean;
          value?: string;
        },
    group: number,
    extra: Partial<Completion> = {},
  ) {
    const constant = field.isStatic && field.isFinal;
    this.add({
      label: field.name,
      type: typeString(field.type),
      kind: constant ? 'constant' : 'field',
      insert: field.name,
      // IntelliJ shows a constant's value: MAX ( = 10).
      tail:
        constant && field.value !== undefined
          ? ` ( = ${field.value})`
          : undefined,
      group,
      isStatic: field.isStatic,
      ...extra,
    });
  }

  instanceMembers(type: JType, cls: ClassDecl | undefined, own: boolean) {
    const { methods, fields } = this.universe.members(type, this.offset);
    const receiver = type.dims > 0 ? 'array' : type.name;
    // A protected JDK member (Object.clone, finalize) is not reachable through other objects.
    const reachable = (member: {
      isProtected?: boolean;
      declaring: ClassInfo;
    }) =>
      !member.isProtected ||
      own ||
      !member.declaring.qualified.startsWith('java.') ||
      (!!cls && simpleName(cls.name) === simpleName(receiver));
    for (const field of fields) {
      if (field.isStatic) continue;
      const isPrivate =
        'isPrivate' in field &&
        Boolean((field as { isPrivate?: boolean }).isPrivate);
      if (!this.visible(field.owner, isPrivate, cls) || !reachable(field))
        continue;
      this.addField(
        field,
        this.memberWeight(field, field.type, receiver, true),
        { bold: this.isOwnMember(field.declaring, receiver) },
      );
    }
    for (const method of methods) {
      if (method.isStatic) continue;
      const isPrivate =
        'isPrivate' in method &&
        Boolean((method as { isPrivate?: boolean }).isPrivate);
      if (!this.visible(method.owner, isPrivate, cls) || !reachable(method))
        continue;
      if (
        'isConstructor' in method &&
        (method as { isConstructor?: boolean }).isConstructor
      )
        continue;
      // this.solve() inside solve: the recursion goes last.
      const current = own ? methodAt(this.model, this.offset) : undefined;
      const recursive =
        !!current &&
        current.name === method.name &&
        simpleName(method.declaring.name) === simpleName(receiver);
      this.addMethod(
        method,
        this.memberWeight(method, method.returnType, receiver, false, {
          recursive,
        }),
        { bold: this.isOwnMember(method.declaring, receiver) },
      );
    }
    if (simpleName(receiver) === 'String' && type.dims === 0)
      this.stringArgumentItems();
  }

  /**
   * IntelliJ's ready-made calls on a String: getBytes(StandardCharsets.UTF_8),
   * toLowerCase(Locale.ROOT), toUpperCase(Locale.ROOT); first among equal matches.
   */
  stringArgumentItems() {
    const calls: [string, string, string, string][] = [
      [
        'getBytes',
        'StandardCharsets.UTF_8',
        'java.nio.charset.StandardCharsets',
        'byte[]',
      ],
      ['toLowerCase', 'Locale.ROOT', 'java.util.Locale', 'String'],
      ['toUpperCase', 'Locale.ROOT', 'java.util.Locale', 'String'],
    ];
    for (const [method, argument, imported, result] of calls) {
      const text = `${method}(${argument})`;
      this.add(
        {
          label: method,
          tail: `(${argument})`,
          type: result,
          kind: 'method',
          insert: text,
          imports: [imported],
          group: this.weight(Kind.normal, 2, Near.own, { name: method }),
          bold: true,
          priority: 1,
          filter: text,
        },
        text,
      );
    }
  }

  /**
   * IntelliJ offers a collection's or an array's stream operations right after the dot:
   * list.m → stream().map(…), nums.s → Arrays.stream(nums).sum().
   */
  streamChains(type: JType, start: number, dot: number) {
    let stream: JType | undefined;
    let arrayText: string | undefined;
    if (type.dims === 1) {
      const element = { ...type, dims: 0 };
      const primitive: Record<string, string> = {
        int: 'IntStream',
        long: 'LongStream',
        double: 'DoubleStream',
      };
      if (isPrimitive(element)) {
        if (!primitive[element.name]) return;
        stream = simpleType(primitive[element.name]!);
      } else stream = simpleType('Stream', [element]);
      arrayText = this.source.slice(
        this.tokens[start]!.start,
        this.tokens[dot]!.start,
      );
    } else if (type.dims === 0) {
      // A collection or an Optional: whatever its stream() gives.
      const method = this.universe
        .members(type, this.offset)
        .methods.find(
          ({ name, params, isStatic }) =>
            name === 'stream' && !params.length && !isStatic,
        );
      if (!method || !/Stream$/.test(method.returnType.name)) return;
      stream = method.returnType;
    }
    if (!stream) return;
    const own = this.universe.resolve(type.name, this.offset);
    const ownNames = new Set(
      type.dims === 0 && own
        ? this.universe
            .members(simpleType(own.name), this.offset)
            .methods.filter(
              (method) =>
                simpleName(method.declaring.name) === simpleName(own.name),
            )
            .map(({ name }) => name)
        : [],
    );
    for (const method of this.universe.members(stream, this.offset).methods) {
      if (
        method.isStatic ||
        method.declaring.name === 'Object' ||
        ['forEach', 'forEachOrdered', 'close'].includes(method.name)
      )
        continue;
      const call = method.params.length
        ? `${method.name}($0)`
        : `${method.name}()`;
      const bold = ownNames.has(method.name);
      this.add(
        {
          label: `stream().${method.name}`,
          tail: methodTail(method.params),
          type: typeString(method.returnType),
          kind: 'method',
          insert:
            arrayText !== undefined
              ? `Arrays.stream(${arrayText}).${call}`
              : `stream().${call}`,
          from: arrayText !== undefined ? this.tokens[start]!.start : undefined,
          imports: arrayText !== undefined ? ['java.util.Arrays'] : undefined,
          snippet: true,
          parameterHints: method.params.length > 0,
          group: this.weight(Kind.normal, 2, bold ? 1.5 : 2.5, {
            name: method.name,
          }),
          bold,
          filter: method.name,
        },
        method.name,
      );
    }
  }

  staticMembers(info: ClassInfo, cls: ClassDecl | undefined) {
    const type = simpleType(info.name);
    const { methods, fields } = this.universe.members(type, this.offset);
    for (const field of fields) {
      if (!field.isStatic) continue;
      const isPrivate = Boolean((field as { isPrivate?: boolean }).isPrivate);
      if (!this.visible(field.owner, isPrivate, cls)) continue;
      const isEnumConstant =
        info.kind === 'enum' &&
        simpleName(field.declaring.name) === simpleName(info.name) &&
        simpleName(field.type.name) === simpleName(info.name);
      this.addField(
        field,
        isEnumConstant
          ? 0
          : this.memberWeight(field, field.type, info.name, true, {
              statics: 1,
            }),
        {
          bold: true,
          ...(isEnumConstant ? { kind: 'enumMember' } : {}),
        },
      );
    }
    const factory = info.qualified === 'java.util.Collections';
    for (const method of methods) {
      if (!method.isStatic) continue;
      // A static method of an interface belongs to that interface only.
      if (
        method.declaring.kind === 'interface' &&
        simpleName(method.declaring.name) !== simpleName(info.name)
      )
        continue;
      const isPrivate = Boolean((method as { isPrivate?: boolean }).isPrivate);
      if (!this.visible(method.owner, isPrivate, cls)) continue;
      this.addMethod(
        method,
        factory
          ? this.weight(Kind.collectionFactory, 2, Near.own, {
              name: method.name,
            })
          : this.memberWeight(method, method.returnType, info.name, false),
        { bold: true },
      );
    }
    for (const nested of this.universe.nestedClasses(info)) {
      this.add({
        label: simpleName(nested.name),
        kind: classKind(nested),
        insert: simpleName(nested.name),
        group: this.weight(Kind.normal, 2, Near.own, { statics: 2 }),
        tail: typeParamsTail(nested),
      });
    }
    const keywordWeight = this.weight(Kind.normal, 2, Near.keyword, {
      statics: 2,
    });
    this.add({
      label: 'class',
      kind: 'keyword',
      insert: 'class',
      group: keywordWeight,
      bold: true,
    });
    for (let outer = cls; outer; outer = outer.outer) {
      if (outer.name === info.name) {
        this.add({
          label: 'this',
          kind: 'keyword',
          insert: 'this',
          group: keywordWeight,
          bold: true,
        });
        this.add({
          label: 'super',
          kind: 'keyword',
          insert: 'super',
          group: keywordWeight,
          bold: true,
        });
      }
    }
  }

  /** Whether the expression at start begins a statement (for postfix statement templates). */
  startsStatement(start: number) {
    const before = this.text(start - 1);
    if (
      before === undefined ||
      before === '{' ||
      before === ';' ||
      before === '}' ||
      before === 'else'
    )
      return true;
    if (before === '->') return true;
    if (before === ')') return this.isControlHeaderEnd(start - 1);
    if (before === ':') return true;
    return false;
  }

  /** The expression at start is the whole body of a lambda, which takes no ";": x -> |. */
  isLambdaBody(start: number) {
    return this.text(start - 1) === '->' && !this.isSwitchRule(start - 1);
  }

  isControlHeaderEnd(paren: number) {
    let depth = 0;
    for (let j = paren; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')') depth++;
      else if (text === '(' && --depth === 0)
        return ['if', 'for', 'while'].includes(this.text(j - 1) ?? '');
    }
    return false;
  }

  postfix(start: number, dot: number, inferred: Inferred) {
    const from = this.tokens[start]!.start;
    const text = this.source.slice(from, this.tokens[dot]!.start);
    const type = inferred.kind === 'value' ? inferred.type : undefined;
    const element = type
      ? iteratedType(this.universe, type, this.offset)
      : undefined;
    const taken = new Set(
      localsAt(this.model, this.offset).map(({ name }) => name),
    );
    const isCollection =
      !!type && !!this.universe.asSuper(type, 'Collection', this.offset);
    const isThrowable =
      !!type && !!this.universe.asSuper(type, 'Throwable', this.offset);
    const single =
      start === dot - 1 && this.tokens[start]!.kind === 'ident'
        ? this.text(start)
        : undefined;
    const templates = postfixTemplates({
      text,
      type,
      isType: inferred.kind === 'type',
      statement: this.startsStatement(start),
      lambda: this.isLambdaBody(start),
      ...this.writing,
      element,
      isCollection,
      isList: !!type && !!this.universe.asSuper(type, 'List', this.offset),
      isAutoCloseable:
        !!type && !!this.universe.asSuper(type, 'AutoCloseable', this.offset),
      // A class without public constructors (Math, Arrays) cannot be created.
      instantiable:
        inferred.kind === 'type' &&
        (inferred.info.isAbstract ||
          inferred.info.kind === 'interface' ||
          !inferred.info.qualified.startsWith('java.') ||
          inferred.info.constructors.length > 0),
      isThrowable,
      variableName: single,
      generic: inferred.kind === 'type' && inferred.info.typeParams.length > 0,
      expressionName: this.expressionName(text, taken),
      notNull: this.knownNotNull(start, dot),
      taken,
    });
    for (const item of templates) {
      if (item.label === 'field' && type) {
        this.addFieldPostfix(item, text, type, from, dot, taken);
        continue;
      }
      // The expression and its dot are removed; the template is inserted in their place.
      this.add(
        {
          ...item,
          extraEdits: [{ from, to: this.tokens[dot]!.end, text: '' }],
          group: item.label === this.prefix ? -1 : item.group,
        },
        item.label,
      );
    }
  }

  /**
   * Whether the expression start..dot cannot be null as IntelliJ's flow analysis sees it: a
   * new object, a literal, or a variable already dereferenced (words.iterator()) or set from
   * a call in this method.
   */
  knownNotNull(start: number, dot: number) {
    const first = this.tokens[start]!;
    if (first.text === 'new' || first.kind === 'string') return true;
    if (dot !== start + 1 || first.kind !== 'ident') return false;
    const method = methodAt(this.model, this.offset);
    if (!method) return false;
    for (
      let j = start - 1;
      j >= 0 && this.tokens[j]!.start > method.bodyStart;
      j--
    ) {
      if (this.text(j) !== first.text) continue;
      if (this.text(j + 1) === '.') return true;
      if (this.text(j + 1) === '=' && this.tokens[j + 2]?.kind === 'ident')
        return true;
    }
    return false;
  }

  /**
   * The name IntelliJ derives from an expression: the variable's own name (made unique:
   * nums1), a getter's property (text.isEmpty() → empty), a method's name.
   */
  expressionName(text: string, taken: Set<string>): string | undefined {
    let base: string | undefined;
    const trimmed = text.trim();
    if (/^[A-Za-z_$][\w$]*$/.test(trimmed)) base = trimmed;
    else {
      const call = /([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*$/.exec(trimmed);
      if (call) {
        const method = call[1]!;
        const property = /^(?:get|is)([A-Z].*)$/.exec(method);
        base = property
          ? property[1]!.charAt(0).toLowerCase() + property[1]!.slice(1)
          : method;
      }
    }
    if (!base) return undefined;
    const fields = new Set(
      classAt(this.model, this.offset)?.declaredFields.map(
        ({ name }) => name,
      ) ?? [],
    );
    let name = base;
    for (let i = 1; taken.has(name) || fields.has(name); i++)
      name = `${base}${i}`;
    return name;
  }

  /** .field: assigns the expression to a new field, declared after the class's fields. */
  addFieldPostfix(
    item: Completion,
    text: string,
    type: JType,
    from: number,
    dot: number,
    taken: Set<string>,
  ) {
    const cls = classAt(this.model, this.offset);
    if (!cls) return;
    const name = this.expressionName(text, new Set()) ?? 'field';
    const fields = new Set(cls.declaredFields.map(({ name: field }) => field));
    let unique = name;
    for (let i = 1; fields.has(unique); i++) unique = `${name}${i}`;
    // After the last field's line, or at the start of the body.
    const last = cls.declaredFields
      .filter(({ nameStart }) => nameStart > cls.bodyStart)
      .at(-1);
    const lineEnd = last
      ? this.source.indexOf('\n', last.nameStart)
      : this.source.indexOf('\n', cls.bodyStart);
    const at = lineEnd < 0 ? this.source.length : lineEnd + 1;
    const lineStart = last
      ? this.source.lastIndexOf('\n', last.nameStart) + 1
      : at;
    const indent = last
      ? /^[ \t]*/.exec(this.source.slice(lineStart))![0]
      : '    ';
    const declaration = `${indent}private ${this.written(type)} ${unique};\n`;
    const target = taken.has(unique) ? `this.${unique}` : unique;
    this.add(
      {
        ...item,
        insert: `${esc(target)} = ${esc(text)}${item.insert.endsWith(';$0') ? ';' : ''}$0`,
        imports: this.importsOf(type),
        extraEdits: [
          { from: at, to: at, text: declaration },
          { from, to: this.tokens[dot]!.end, text: '' },
        ],
      },
      item.label,
    );
  }

  // ---------------------------------------------------------------- method references

  methodReference() {
    this.context = 'methodReference';
    const target = this.qualifierTarget(this.k - 1);
    if (!target?.inferred) {
      this.understood = false;
      return;
    }
    const { inferred } = target;
    const { methods } = this.universe.members(inferred.type, this.offset);
    const names = new Map<string, ResolvedMethod>();
    for (const method of methods) {
      if (inferred.kind === 'value' && method.isStatic) continue;
      if (!names.has(method.name)) names.set(method.name, method);
    }
    for (const method of names.values()) {
      this.add({
        label: method.name,
        type: typeString(method.returnType),
        kind: 'method',
        insert: method.name,
        group: method.declaring.name === 'Object' ? 2 : 0,
        isStatic: method.isStatic,
        bold:
          simpleName(method.declaring.name) === simpleName(inferred.type.name),
      });
    }
    if (inferred.kind === 'type')
      this.add({ label: 'new', kind: 'keyword', insert: 'new', group: 1 });
  }

  // ---------------------------------------------------------------- new

  afterNew() {
    this.context = 'new';
    const expected = this.expectedType(this.k - 1);
    this.expected = expected;
    const argsFollow =
      this.source[this.wordEnd] === '(' || this.source[this.wordEnd] === '<';
    // Primitive types only as the arrays that fit: int[] for int[], all of them for Object.
    for (const keyword of primitiveKeywords) {
      const fits =
        !expected ||
        (expected.dims > 0 && expected.name === keyword) ||
        (expected.dims === 0 && expected.name === 'Object');
      if (!fits) continue;
      this.add({
        label: keyword,
        tail: '[]',
        kind: 'keyword',
        insert: `${keyword}[$0]`,
        snippet: true,
        group: -1,
        bold: true,
        filter: keyword,
      });
    }
    for (const entry of this.allClasses()) {
      const info = entry.info;
      if (
        entry.kind === 'annotation' ||
        entry.kind === 'enum' ||
        entry.noConstructor ||
        entry.simple.includes('.')
      )
        continue;
      // What does not fit the letters typed is dropped before its members are read.
      if (matchRank(this.prefix, entry.simple, false, true) === undefined)
        continue;
      if (
        info &&
        info.constructors.length === 0 &&
        !info.isAbstract &&
        info.qualified.startsWith('java.') &&
        info.kind === 'class' &&
        !['Object'].includes(info.name)
      ) {
        // Utility classes (Math, Arrays, Collections…) cannot be instantiated.
        continue;
      }
      const compatible =
        !!expected &&
        !!info &&
        expected.dims === 0 &&
        this.assignable(simpleType(info.name), expected);
      const reference = this.classReference(entry);
      let insert = reference.text;
      let snippet = false;
      let parameterHints = false;
      if (
        expected &&
        expected.dims > 0 &&
        info &&
        simpleName(info.name) === simpleName(expected.name)
      ) {
        this.add(
          {
            label: entry.simple,
            type: entry.pkg,
            kind: entry.kind,
            insert: `${reference.text}[$0]`,
            snippet: true,
            imports: reference.imports,
            group: -1,
            filter: entry.simple,
            tail: '[]',
          },
          entry.simple,
        );
        continue;
      }
      if (!argsFollow && info) {
        const generic = info.typeParams.length > 0;
        const withArgs = info.constructors.some((params) => params.length > 0);
        const abstract = info.isAbstract || info.kind === 'interface';
        if (abstract) {
          const made = compatible ? this.creatable(expected!) : undefined;
          const body = this.anonymousBody(info, made ?? simpleType(info.name));
          if (!body) continue;
          // IntelliJ writes the anonymous class's type arguments: new Comparator<String>().
          const args =
            generic && made?.args.length
              ? `<${made.args.map((arg) => this.written(arg)).join(', ')}>`
              : generic
                ? '<>'
                : '';
          insert = `${reference.text}${args}() {\n${body}\n}`;
          snippet = true;
        } else {
          // With the type arguments known the diamond is closed; otherwise the caret goes in it.
          const diamond = generic
            ? compatible && expected!.args.length && expected!.name !== 'var'
              ? '<>'
              : '<$1>'
            : '';
          insert = `${reference.text}${diamond}(${withArgs ? '$0' : ''})${withArgs ? '' : '$0'}`;
          snippet = true;
          parameterHints = withArgs;
        }
      }
      // A class that fits shows how it is created: ArrayDeque<> (java.util), Deque<Integer>{...}.
      let tail = info ? typeParamsTail(info) : undefined;
      if (compatible && info) {
        const abstract = info.isAbstract || info.kind === 'interface';
        const generic = info.typeParams.length > 0;
        const args =
          expected!.args.length &&
          info.typeParams.length === expected!.args.length
            ? `<${expected!.args.map((arg) => typeString(arg)).join(', ')}>`
            : '<>';
        tail = `${generic ? (abstract ? args : '<>') : ''}${abstract ? '{...}' : ''} (${entry.pkg})`;
      }
      this.add(
        {
          label: entry.simple,
          tail,
          type: compatible ? undefined : entry.pkg || undefined,
          kind: entry.kind,
          insert,
          snippet,
          parameterHints,
          imports: reference.imports,
          // IntelliJ finds new String() unlikely and puts it last.
          group:
            (compatible ? 0 : 2) +
            this.classProximity(entry) * 0.01 +
            (entry.qualified === 'java.lang.String' && !compatible ? 10 : 0),
          liftGroup: compatible ? 0 : 1,
          filter: entry.simple,
        },
        entry.simple,
      );
    }
  }

  /** Method stubs of an anonymous class: the abstract methods of an interface or abstract class. */
  /**
   * The type an anonymous class is made of where `expected` is wanted: `Comparator<? super E>` of
   * a list of numbers is `Comparator<Integer>`, as no class is made of a wildcard, nor of a type
   * variable of the method called.
   */
  creatable(expected: JType): JType {
    const { expectedAt: at } = this;
    const exact =
      (at &&
        expectedArgumentType(
          { ...this.ctx, offset: this.offset },
          at.open,
          at.argIndex,
        )) ||
      expected;
    return {
      ...exact,
      args: exact.args.map((arg) => {
        const own = arg.wildcard ? (arg.bound ?? simpleType('Object')) : arg;
        return own.dims ||
          this.universe.resolve(own.name, this.offset) ||
          this.universe.typeVariable(own.name, this.offset)
          ? own
          : simpleType('Object');
      }),
    };
  }

  anonymousBody(info: ClassInfo, type: JType): string | undefined {
    // What every object has (Comparator writes equals once more) needs no body.
    const common = ['equals/1', 'hashCode/0', 'toString/0'];
    const methods = this.universe
      .members(type, this.offset)
      .methods.filter(
        (method) =>
          method.isAbstract &&
          !method.isStatic &&
          !(
            info.kind === 'interface' &&
            common.includes(`${method.name}/${method.params.length}`)
          ),
      );
    if (!methods.length) return undefined;
    // The caret goes to the first body; the others have their values as they are.
    return methods
      .map((method, index) =>
        this.stub(method, true, '\t', 'public', index === 0),
      )
      .join('\n\n');
  }

  stub(
    method: MethodInfo,
    implement: boolean,
    indent = '',
    access = 'public',
    caret = true,
  ) {
    const params = method.params
      .map(
        ({ type, name, varargs }) => `${this.written(type, varargs)} ${name}`,
      )
      .join(', ');
    const returnType = this.written(method.returnType);
    const typeParams = method.typeParams.length
      ? `<${method.typeParams.map(({ name }) => name).join(', ')}> `
      : '';
    let body: string;
    if (implement) {
      body =
        method.returnType.name === 'void' && method.returnType.dims === 0
          ? caret
            ? '$0'
            : ''
          : `return ${caret ? `\${0:${defaultValue(method.returnType)}}` : defaultValue(method.returnType)};`;
    } else {
      const call = `super.${method.name}(${method.params.map(({ name }) => name).join(', ')})`;
      body =
        method.returnType.name === 'void' && method.returnType.dims === 0
          ? `${call};$0`
          : `return ${call};$0`;
    }
    return [
      `${indent}@Override`,
      `${indent}${access} ${typeParams}${returnType} ${method.name}(${params})${method.throws?.length ? ` throws ${method.throws.map((thrown) => this.written(thrown)).join(', ')}` : ''} {`,
      `${indent}\t${body}`,
      `${indent}}`,
    ].join('\n');
  }

  // ---------------------------------------------------------------- type positions

  /**
   * After extends / implements / throws / instanceof, in catch (…), and inside the type
   * arguments of a type: only types are offered.
   */
  typeContext() {
    let i = this.k - 1;
    const typeish = (text: string | undefined, token?: Token) =>
      !!token &&
      (token.kind === 'ident' ||
        ['.', '<', '>', ',', '?', '&', '[', ']', '|'].includes(text!) ||
        text === 'extends' ||
        text === 'super');
    // Walk back over the types already written in this list.
    let sawComma = false;
    while (i >= 0 && typeish(this.text(i), this.tokens[i])) {
      if (this.text(i) === 'extends' || this.text(i) === 'super') break;
      if (this.text(i) === ',') sawComma = true;
      i--;
    }
    const keyword = this.text(i);
    const prev = this.text(this.k - 1);
    if (
      keyword === 'extends' ||
      keyword === 'implements' ||
      keyword === 'throws' ||
      keyword === 'permits'
    ) {
      if (keyword === 'extends' && this.text(i - 1) === '?') {
        this.context = 'type';
        this.addTypes(0, (entry) => entry.kind !== 'annotation');
        return true;
      }
      // Class headers: class X extends | implements A, |.
      const header = this.classHeaderKind(i);
      if (!header && keyword !== 'throws' && keyword !== 'extends')
        return false;
      if (prev !== keyword && prev !== ',' && prev !== '&') return false;
      this.context = 'type';
      if (keyword === 'throws') {
        this.throwableTypes();
        return true;
      }
      if (header === 'generic') {
        this.addTypes(0, (entry) => entry.kind !== 'annotation');
        return true;
      }
      const wantInterfaces =
        keyword === 'implements' ||
        header === 'interface' ||
        (keyword === 'extends' && sawComma);
      const declared = this.declaredName(i);
      this.addTypes(
        0,
        (entry) =>
          entry.simple !== declared &&
          (wantInterfaces
            ? entry.kind === 'interface'
            : (entry.kind === 'class' || entry.kind === 'abstractClass') &&
              !entry.info?.isFinal),
      );
      if (keyword === 'extends' && header === 'class') {
        // class X extends Y | implements
      }
      return true;
    }
    if (prev === 'implements' || prev === 'extends') return false;
    // catch (Exception | Other e)
    const open = this.unclosedParen(this.k - 1);
    if (
      open >= 0 &&
      this.text(open - 1) === 'catch' &&
      (prev === '(' || prev === '|')
    ) {
      this.context = 'type';
      if (prev === '(')
        this.add({
          label: 'final',
          kind: 'keyword',
          insert: 'final ',
          group: -1,
          bold: true,
        });
      this.throwableTypes();
      return true;
    }
    if (prev === 'instanceof') {
      this.context = 'type';
      this.addTypes(0, (entry) => entry.kind !== 'annotation');
      this.add({
        label: 'final',
        kind: 'keyword',
        insert: 'final ',
        group: 2,
        bold: true,
      });
      return true;
    }
    // Type arguments: List<| or Map<String, |. At the start of a statement IntelliJ cannot
    // tell List< from a comparison yet and completes an expression.
    if (
      (prev === '<' ||
        (prev === ',' && this.insideTypeArguments(this.k - 1))) &&
      this.insideTypeArguments(this.k - 1) &&
      !this.statementStartGeneric()
    ) {
      this.context = 'type';
      this.addTypes(0, (entry) => entry.kind !== 'annotation');
      if (prev === '<')
        this.add({
          label: '?',
          kind: 'keyword',
          insert: '?',
          group: 3,
          filter: '?',
        });
      return true;
    }
    return false;
  }

  /**
   * After throws and in catch: the exceptions first, then every other class (IntelliJ lifts
   * a shorter name, Runtime, to just below the exception it begins).
   */
  throwableTypes() {
    for (const entry of this.allClasses()) {
      if (entry.kind === 'annotation') continue;
      this.addClass(entry, this.isSubclassOf(entry, 'Throwable') ? 0 : 1);
    }
  }

  /** The type arguments at the cursor belong to a name that starts a statement in code. */
  statementStartGeneric() {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '>') depth++;
      else if (text === '<') {
        if (depth-- > 0) continue;
        let start = j - 1;
        while (
          this.text(start - 1) === '.' &&
          this.tokens[start - 2]?.kind === 'ident'
        )
          start -= 2;
        const before = this.text(start - 1);
        if (!['{', '}', ';'].includes(before ?? '')) return false;
        const cls = classAt(this.model, this.offset);
        return !!cls && !!this.enclosingCode(cls);
      } else if ([';', '{', '}', '(', ')', '='].includes(text ?? ''))
        return false;
    }
    return false;
  }

  /**
   * In a class header after its name (class A exten|) or after a method's parameters
   * (void f() thro|): extends, implements, permits, throws.
   */
  headerKeywords() {
    if (!this.prefix) return false;
    let j = this.k - 1;
    const prev = this.text(j);
    // void f(…) thro|: a method declaration, not a call.
    if (prev === ')') {
      const open = this.openerOfParen(j);
      const name = this.tokens[open - 1];
      const type = this.tokens[open - 2];
      // In a class body, not in code (the header does not parse yet, so no method is known).
      const cls = classAt(this.model, this.offset);
      const method = methodAt(this.model, this.offset);
      const inCode =
        !!method &&
        method.bodyStart < this.offset &&
        this.offset < method.bodyEnd;
      if (
        name?.kind === 'ident' &&
        type &&
        (type.kind === 'ident' ||
          ['>', ']', 'void', ...primitiveKeywords].includes(type.text)) &&
        !!cls &&
        !inCode &&
        this.text(open - 2) !== 'new'
      ) {
        this.context = 'classBody';
        this.addKeyword('throws', 0);
        return true;
      }
      // record Point(int x) imp|
      if (name?.kind === 'ident' && this.text(open - 2) === 'record') {
        this.context = 'topLevel';
        this.addKeyword('implements', 0);
        return true;
      }
      return false;
    }
    // Skip the type parameters: class A<T> ext|.
    if (prev === '>') {
      let depth = 0;
      for (; j >= 0; j--) {
        const text = this.text(j);
        if (text === '>') depth++;
        else if (text === '<' && --depth === 0) break;
      }
      j--;
    }
    const name = this.tokens[j];
    const kind = this.text(j - 1);
    if (
      name?.kind === 'ident' &&
      ['class', 'interface', 'enum'].includes(kind ?? '')
    ) {
      this.context = 'topLevel';
      const keywords =
        kind === 'interface'
          ? ['extends', 'permits']
          : kind === 'enum'
            ? ['implements']
            : ['extends', 'implements', 'permits'];
      for (const keyword of keywords) this.addKeyword(keyword, 0);
      return true;
    }
    // class A extends B imp|
    for (let i = this.k - 1; i >= 0; i--) {
      const text = this.text(i);
      if (text === '{' || text === ';' || text === '}' || text === '(') break;
      if (text === 'extends' && this.classHeaderKind(i) === 'class') {
        this.context = 'topLevel';
        this.addKeyword('implements', 0);
        return true;
      }
    }
    return false;
  }

  /** The name declared by the class header that contains the keyword at index. */
  declaredName(index: number) {
    for (let j = index - 1; j >= 0; j--) {
      const text = this.text(j);
      if (
        text === 'class' ||
        text === 'interface' ||
        text === 'enum' ||
        text === 'record'
      )
        return this.text(j + 1);
      if (text === '{' || text === '}' || text === ';') return undefined;
    }
    return undefined;
  }

  /** 'class' | 'interface' | 'generic' when the keyword at index belongs to a declaration header. */
  classHeaderKind(
    index: number,
  ): 'class' | 'interface' | 'generic' | undefined {
    let depth = 0;
    for (let j = index - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '>') depth++;
      else if (text === '<') {
        if (depth === 0) return 'generic';
        depth--;
      } else if (
        depth === 0 &&
        (text === 'class' || text === 'enum' || text === 'record')
      )
        return 'class';
      else if (depth === 0 && text === 'interface') return 'interface';
      else if (
        text === '{' ||
        text === '}' ||
        text === ';' ||
        text === '(' ||
        text === ')'
      )
        return undefined;
    }
    return undefined;
  }

  unclosedParen(index: number) {
    let depth = 0;
    for (let j = index; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')') depth++;
      else if (text === '(') {
        if (depth === 0) return j;
        depth--;
      } else if (text === '{' || text === '}' || text === ';') {
        if (depth === 0) return -1;
      }
    }
    return -1;
  }

  /** Whether the "<" or "," at index is inside the type arguments of a type. */
  insideTypeArguments(index: number) {
    let depth = 0;
    for (let j = index; j >= 0; j--) {
      const token = this.tokens[j]!;
      if (token.text === '>') depth++;
      else if (token.text === '<') {
        if (depth === 0) {
          const before = this.tokens[j - 1];
          return (
            (before?.kind === 'ident' && /^[A-Z]/.test(before.text)) ||
            this.text(j - 1) === '.'
          );
        }
        depth--;
      } else if (
        token.kind !== 'ident' &&
        ![',', '.', '?', '[', ']', 'extends', 'super', '&'].includes(
          token.text,
        ) &&
        !(token.kind === 'keyword' && primitiveKeywords.includes(token.text))
      ) {
        return false;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- names

  /** A type has just been written in a declaration: propose variable names. */
  namePosition() {
    const end = this.k;
    let start = end - 1;
    if (start < 0) return false;
    const last = this.tokens[start]!;
    if (!(
      last.kind === 'ident' ||
      last.text === '>' ||
      last.text === ']' ||
      last.text === '...' ||
      (last.kind === 'keyword' &&
        [...primitiveKeywords, 'var'].includes(last.text))
    ))
      return false;
    // Where the type starts: the furthest token from which a type reads up to the cursor.
    let found = -1;
    for (
      let candidate = end - 1;
      candidate >= Math.max(0, end - 60);
      candidate--
    ) {
      const text = this.text(candidate);
      if (
        text === ';' ||
        text === '{' ||
        text === '}' ||
        text === '=' ||
        text === '('
      )
        break;
      if (readType(this.tokens, candidate)?.next === end) found = candidate;
    }
    if (found < 0) return false;
    start = found;
    const type = readType(this.tokens, start)!;
    const before = this.text(start - 1);
    const declarationStart =
      before === undefined ||
      ['{', '}', ';', '(', ',', ':', 'final', '>', ')'].includes(before) ||
      modifierWords.has(before) ||
      (before &&
        this.tokens[start - 1]!.kind === 'ident' &&
        this.text(start - 2) === '@');
    if (!declarationStart) return false;
    // "a > b c" or "(x) y": not declarations.
    if (before === '>' && !this.isTypeParamsEnd(start - 1)) return false;
    if (before === ')' && !this.isAnnotationArgsEnd(start - 1)) return false;
    if (before === ',' && !this.isDeclarationList(start - 1)) return false;
    if (before === ':' && !this.isCaseOrLabel(start - 1)) return false;
    // A single identifier that is a variable is an expression, not a type.
    if (
      type.type.args.length === 0 &&
      type.type.dims === 0 &&
      !isPrimitive(type.type) &&
      start === end - 1
    ) {
      const variable = inferChain(this.ctx, start, end);
      if (variable?.kind === 'value') return false;
    }
    if (
      this.text(start) === 'return' ||
      this.text(start) === 'new' ||
      this.text(start) === 'throw'
    )
      return false;
    this.context = 'name';
    // Names in scope, but not the one being written.
    const taken = new Set(
      localsAt(this.model, this.offset)
        .filter(
          ({ nameStart }) =>
            nameStart < this.prefixStart || nameStart >= this.wordEnd,
        )
        .map(({ name }) => name),
    );
    const cls = classAt(this.model, this.offset);
    for (const field of cls?.declaredFields ?? [])
      if (field.nameStart < this.prefixStart || field.nameStart >= this.wordEnd)
        taken.add(field.name);
    let declared = type.type;
    if (declared.name === 'var') {
      this.understood = false;
      return true;
    }
    const base: string[] = [];
    // for (T item : items): the singular of the iterated variable.
    const open = this.unclosedParen(start - 1);
    const inFor = open >= 0 && this.text(open - 1) === 'for';
    if (inFor) {
      const colon = this.tokens.findIndex(
        (token, index) => index > end && token.text === ':' && index < end + 3,
      );
      const iterated = colon > 0 ? this.text(colon + 1) : undefined;
      const one = iterated && singular(iterated);
      if (one) base.push(one);
    }
    if (open >= 0 && this.text(open - 1) === 'catch')
      declared = { ...declared };
    const header = methodAt(this.model, this.offset);
    const role = inFor
      ? 'foreach'
      : open >= 0 &&
          !['catch', 'try'].includes(this.text(open - 1) ?? '') &&
          (!header || header.bodyStart > this.offset)
        ? 'param'
        : cls && !this.enclosingCode(cls)
          ? 'field'
          : 'local';
    for (const name of suggestNames(declared, taken, role))
      if (!base.includes(name)) base.push(name);
    // As IntelliJ: with a typed prefix that starts none of the names, each longer name is
    // offered after it (a → aString), then the names that contain it.
    const names: string[] = [];
    const prefix = this.prefix;
    if (!prefix) names.push(...base);
    else {
      const starts = base.filter((name) => (matchRank(prefix, name) ?? 9) < 3);
      if (!starts.length)
        for (const name of base)
          if (name.length > 1)
            names.push(prefix + name.charAt(0).toUpperCase() + name.slice(1));
      names.push(...starts);
      for (const name of base)
        if (!starts.includes(name) && matchRank(prefix, name) !== undefined)
          names.push(name);
    }
    names.forEach((name, index) => {
      if (this.items.some((item) => item.label === name)) return;
      this.items.push({
        label: name,
        kind: 'name',
        insert: name,
        group: index * 0.01,
        rank: 1,
      });
    });
    return true;
  }

  isTypeParamsEnd(index: number) {
    // "<T> T name" in a generic method header, or "List<String> name".
    let depth = 0;
    for (let j = index; j >= 0; j--) {
      const text = this.text(j);
      if (text === '>') depth++;
      else if (text === '<' && --depth === 0) {
        const before = this.text(j - 1);
        return (
          before === undefined ||
          modifierWords.has(before) ||
          ['{', '}', ';'].includes(before)
        );
      }
    }
    return false;
  }

  isAnnotationArgsEnd(paren: number) {
    let depth = 0;
    for (let j = paren; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')') depth++;
      else if (text === '(' && --depth === 0) return this.text(j - 2) === '@';
    }
    return false;
  }

  /**
   * Where a parameter's type starts in a method's, constructor's or record's declaration
   * (after "(", "," or final): the types, the primitive types and final.
   */
  parameterType() {
    let at = this.k - 1;
    const afterFinal = this.text(at) === 'final';
    if (afterFinal) at--;
    const prev = this.text(at);
    if ((prev !== '(' && prev !== ',') || !this.isDeclarationList(at))
      return false;
    if (classAt(this.model, this.offset) === undefined) {
      // Only a record header can declare parameters outside a class body.
      const open = this.unclosedParen(at);
      if (this.text(open - 2) !== 'record') return false;
    }
    this.context = 'type';
    for (const keyword of primitiveKeywords) this.addKeyword(keyword, 0);
    if (!afterFinal) this.addKeyword('final', 0);
    // IntelliJ lists annotation types here too (SafeVarargs among the S… types).
    this.addTypes(3);
    return true;
  }

  /** "int a, b": a "," inside a parameter list or after a declarator. */
  isDeclarationList(comma: number) {
    const open = this.unclosedParen(comma);
    if (open >= 0) {
      // Method or lambda parameter list: "(" after a name in a declaration, or a record header.
      const before = this.tokens[open - 1];
      if (!before) return false;
      const cls = classAt(this.model, this.offset);
      const method = cls?.declaredMethods.find(
        ({ paramsOpen }) => paramsOpen === open,
      );
      if (method) return true;
      return (
        before.kind === 'ident' &&
        this.text(open - 2) !== '.' &&
        this.text(open - 2) !== 'new' &&
        (this.tokens[open - 2]?.kind === 'ident' ||
          this.text(open - 2) === '>' ||
          this.text(open - 2) === ']' ||
          primitiveKeywords.includes(this.text(open - 2) ?? '') ||
          this.text(open - 2) === 'void' ||
          this.text(open - 2) === 'record')
      );
    }
    return false;
  }

  isCaseOrLabel(colon: number) {
    for (let j = colon - 1; j >= 0 && j > colon - 12; j--) {
      const text = this.text(j);
      if (text === 'case' || text === 'default') return true;
      if (text === ';' || text === '{' || text === '}' || text === '?')
        return false;
    }
    return false;
  }

  // ---------------------------------------------------------------- switch cases

  caseLabel() {
    const prev = this.text(this.k - 1);
    if (prev !== 'case' && !(prev === ',' && this.isCaseOrLabel(this.k)))
      return false;
    if (prev === ',') {
      let j = this.k - 1;
      while (
        j >= 0 &&
        // Past the label, or in a call: what stands there is no constant of the case.
        !['case', ';', '{', '->', ':', '('].includes(this.text(j)!)
      )
        j--;
      if (this.text(j) !== 'case') return false;
    }
    const selector = this.switchSelector();
    if (!selector) return false;
    const info = this.universe.resolve(selector.name, this.offset);
    if (info?.kind !== 'enum') return false;
    this.context = 'case';
    // As IntelliJ: the constants, null, then the types a pattern could name (the enum, Object);
    // an uppercase letter is found anywhere in them.
    const candidates: Completion[] = [];
    const after =
      prev === 'case' && this.switchStyle() === '->'
        ? ' -> '
        : prev === 'case'
          ? ':'
          : '';
    const followed = /^\s*(->|:|,)/.test(this.source.slice(this.wordEnd));
    for (const field of info.fields)
      if (
        field.isStatic &&
        simpleName(field.type.name) === simpleName(info.name)
      )
        candidates.push({
          label: field.name,
          kind: 'enumMember',
          insert: followed ? field.name : field.name + after,
          group: 0,
          isStatic: true,
          type: simpleName(info.name),
        });
    candidates.push(
      { label: 'null', kind: 'keyword', insert: 'null', group: 1, bold: true },
      {
        label: simpleName(info.name),
        kind: 'enum',
        insert: simpleName(info.name),
        group: 2,
        type: info.pkg || undefined,
      },
      {
        label: 'Object',
        kind: 'class',
        insert: 'Object',
        group: 3,
        type: 'java.lang',
      },
    );
    for (const item of candidates) {
      const rank = matchRank(this.prefix, item.label, true);
      const at = item.label.toLowerCase().indexOf(this.prefix.toLowerCase());
      if (rank !== undefined) this.items.push({ ...item, rank });
      else if (/^[A-Z]/.test(this.prefix) && at > 0)
        this.items.push({ ...item, rank: 4 });
    }
    return true;
  }

  /** The type of the selector of the switch whose block contains the cursor. */
  switchSelector(): JType | undefined {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{') {
        if (depth === 0) {
          if (this.text(j - 1) !== ')') return undefined;
          const open = this.openerOfParen(j - 1);
          if (this.text(open - 1) !== 'switch') return undefined;
          const inferred = inferChain(this.ctx, open + 1, j - 1);
          return inferred?.type;
        }
        depth--;
      }
    }
    return undefined;
  }

  openerOfParen(close: number) {
    let depth = 0;
    for (let j = close; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')') depth++;
      else if (text === '(' && --depth === 0) return j;
    }
    return 0;
  }

  // ---------------------------------------------------------------- top level and class body

  topLevel() {
    this.context = 'topLevel';
    const hasPackage = this.model.packageName !== undefined;
    const beforeTypes = !this.model.classes.some(
      (cls) => cls.nameStart < this.offset,
    );
    const keywords = [
      'abstract',
      'class',
      'enum',
      'final',
      'interface',
      'public',
      'record',
      'sealed',
      'non-sealed',
    ];
    if (beforeTypes) keywords.push('import');
    if (!hasPackage && !this.model.imports.length && beforeTypes)
      keywords.push('package');
    for (const keyword of keywords) this.addKeyword(keyword, 0);
    // Java 21+ files may declare members at the top (an implicit class): main, psf, geti…
    for (const item of liveTemplates({
      ...this.writing,
      scope: 'classBody',
      variables: [],
      params: [],
      taken: new Set(),
    }))
      this.add(item);
  }

  addKeyword(
    keyword: string,
    group: number,
    voidMethod = false,
    member = false,
  ) {
    const { insert, snippet } = keywordInsert(
      keyword,
      this.source,
      this.wordEnd,
      voidMethod,
      member,
    );
    this.add({
      label: keyword,
      kind: 'keyword',
      insert,
      snippet,
      group,
      bold: true,
      filter: keyword,
    });
  }

  /** The method, constructor, initializer or field initializer containing the cursor. */
  enclosingCode(cls: ClassDecl): MethodDecl | 'initializer' | undefined {
    const method = methodAt(this.model, this.offset);
    if (method && method.bodyStart < this.offset) return method;
    // Initializer blocks and field initializers: an unclosed "{" or "=" inside the class body.
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const token = this.tokens[j]!;
      if (token.start <= cls.bodyStart) break;
      const text = token.text;
      if (text === '}') depth++;
      else if (text === '{') {
        if (depth === 0) return 'initializer';
        depth--;
      } else if (depth === 0 && text === ';') return undefined;
      else if (depth === 0 && text === '=') return 'initializer';
    }
    return undefined;
  }

  classBody(cls: ClassDecl) {
    this.context = 'classBody';
    // The modifiers and annotations already written for this member.
    let i = this.k - 1;
    const present = new Set<string>();
    let firstModifier: number | undefined;
    let override = -1;
    while (i >= 0) {
      const text = this.text(i)!;
      if (modifierWords.has(text)) {
        present.add(text);
        firstModifier = i--;
        continue;
      }
      if (this.tokens[i]!.kind === 'ident' && this.text(i - 1) === '@') {
        if (text === 'Override') override = i;
        i -= 2;
        continue;
      }
      if (text === ')' && this.isAnnotationArgsEnd(i)) {
        i = this.openerOfParen(i) - 3;
        continue;
      }
      break;
    }
    const boundary = this.text(i);
    if (boundary !== undefined && !['{', '}', ';'].includes(boundary)) {
      // Something else precedes (e.g. a type): not a member start.
      if (cls.kind === 'enum' && (boundary === ',' || boundary === '{')) return;
      return;
    }
    if (cls.kind === 'enum' && this.inEnumConstants(cls)) return;
    const hasAccess = accessModifiers.some((modifier) => present.has(modifier));
    // IntelliJ's member keywords (no strictfp; an interface takes no native, synchronized,
    // transient or volatile, but default).
    const keywords = [
      'abstract',
      'class',
      'enum',
      'final',
      'interface',
      'record',
      'static',
      'void',
      'sealed',
      'non-sealed',
      ...primitiveKeywords,
    ];
    if (cls.kind !== 'interface')
      keywords.push('native', 'synchronized', 'transient', 'volatile');
    if (!hasAccess) keywords.push(...accessModifiers);
    if (cls.kind === 'interface') keywords.push('default');
    for (const keyword of keywords) {
      if (present.has(keyword)) continue;
      this.addKeyword(keyword, 0, false, true);
    }
    this.addTypes(3, (entry) => entry.kind !== 'annotation');
    // An annotation before the modifiers stays as it is.
    const modifiersFrom =
      firstModifier === undefined
        ? undefined
        : this.tokens[firstModifier]!.start;
    const onLine =
      modifiersFrom !== undefined &&
      !this.source.slice(modifiersFrom, this.offset).includes('\n');
    // Live templates, also after modifiers (public psvm).
    for (const item of liveTemplates({
      ...this.writing,
      scope: 'classBody',
      className: simpleName(cls.name),
      variables: [],
      params: [],
      taken: new Set(),
    }))
      this.add(item);
    if (
      !present.size ||
      (onLine &&
        [...present].every((modifier) =>
          ['public', 'protected'].includes(modifier),
        ))
    ) {
      this.generatedMembers(
        cls,
        onLine ? modifiersFrom : undefined,
        onLine ? present : new Set(),
        override >= 0 && override < (firstModifier ?? this.k),
      );
    }
  }

  inEnumConstants(cls: ClassDecl) {
    // Before the ";" that ends the constant list.
    for (let j = this.k - 1; j >= 0; j--) {
      const token = this.tokens[j]!;
      if (token.start <= cls.bodyStart) return true;
      if (token.text === ';') return false;
    }
    return true;
  }

  /** Overridable methods of the supertypes: "public String toString() {...}". */
  /**
   * The members IntelliJ offers to generate in a class body, in its order: getters (or a
   * record's accessors), then setters, then the methods to override, nearest supertype first,
   * alphabetically, deprecated ones last; equals, hashCode and toString also "via wizard",
   * which writes them from the fields. Each matches by its name or its whole text.
   */
  generatedMembers(
    cls: ClassDecl,
    from: number | undefined,
    present: Set<string>,
    /** @Override stands before the cursor already. */
    annotated = false,
  ) {
    const publicOnly = present.has('public');
    if (cls.kind === 'interface' || cls.kind === 'annotation') return;
    // Methods written in the file (a record's implicit accessors do not count).
    const written = cls.declaredMethods.filter(
      ({ paramsOpen }) => paramsOpen >= 0,
    );
    const declaredNames = new Set(written.map(({ name }) => name));
    const items: Completion[] = [];
    const fields = [...cls.declaredFields].filter(
      (field) =>
        !cls.enumConstants.includes(field.name) &&
        !(
          cls.kind === 'record' &&
          cls.components.some(({ name }) => name === field.name)
        ),
    );
    if (cls.kind === 'record') {
      for (const component of cls.components) {
        if (declaredNames.has(component.name)) continue;
        items.push({
          label: `public ${typeString(component.type)} ${component.name}`,
          tail: '() {...}',
          kind: 'method',
          insert: `public ${this.written(component.type)} ${component.name}() {\n\treturn ${component.name};\n}$0`,
          snippet: true,
          group: 0,
          filter: component.name,
        });
      }
    }
    fields.sort((a, b) =>
      a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
    );
    const capital = (name: string) =>
      name.charAt(0).toUpperCase() + name.slice(1);
    for (const field of fields) {
      const isBoolean = field.type.name === 'boolean' && field.type.dims === 0;
      const getter = (isBoolean ? 'is' : 'get') + capital(field.name);
      if (declaredNames.has(getter)) continue;
      const type = typeString(field.type);
      const modifiers = field.isStatic ? 'public static' : 'public';
      items.push({
        label: `public ${type} ${getter}`,
        tail: '() {...}',
        kind: 'method',
        insert: `${modifiers} ${this.written(field.type)} ${getter}() {\n\treturn ${field.name};\n}$0`,
        snippet: true,
        group: 0,
        filter: getter,
      });
    }
    for (const field of fields) {
      const setter = 'set' + capital(field.name);
      if (field.isFinal || declaredNames.has(setter)) continue;
      const type = typeString(field.type);
      const owner = field.isStatic ? simpleName(cls.name) : 'this';
      const modifiers = field.isStatic ? 'public static' : 'public';
      items.push({
        label: `public void ${setter}`,
        tail: `(${type} ${field.name}) {...}`,
        kind: 'method',
        insert: `${modifiers} void ${setter}(${this.written(field.type)} ${field.name}) {\n\t${owner}.${field.name} = ${field.name};\n}$0`,
        snippet: true,
        group: 0,
        filter: setter,
      });
    }
    // Methods to override: nearest supertypes first, Object last.
    const self = simpleType(
      cls.name,
      cls.typeParams.map(({ name }) => simpleType(name)),
    );
    const ancestors = this.universe.ancestors(self, this.offset).slice(1);
    ancestors.sort(
      (a, b) =>
        Number(a.info.name === 'Object') - Number(b.info.name === 'Object'),
    );
    const declared = new Set(
      written.map((method) => `${method.name}/${method.params.length}`),
    );
    const seen = new Set<string>();
    const instanceFields = fields.filter((field) => !field.isStatic);
    for (const { info, type } of ancestors) {
      const bindings = bindingsFor(info, type);
      const methods = [...info.methods].sort(
        (a, b) =>
          Number(!!a.isDeprecated) - Number(!!b.isDeprecated) ||
          a.name.toLowerCase().localeCompare(b.name.toLowerCase()) ||
          a.params.length - b.params.length,
      );
      for (const method of methods) {
        const key = `${method.name}/${method.params.length}`;
        if (method.isStatic || (method as { isPrivate?: boolean }).isPrivate)
          continue;
        if (declared.has(key) || seen.has(key)) continue;
        seen.add(key);
        // A final method (getClass, Enum.equals) is not offered, nor a protected one after public.
        if (method.isFinal) continue;
        if (
          info.kind === 'interface' &&
          this.hasDefaultBody(info, method) &&
          info.qualified.startsWith('java.')
        )
          continue;
        const access = method.isProtected ? 'protected' : 'public';
        if (publicOnly && access !== 'public') continue;
        const resolved: MethodInfo = {
          ...method,
          params: method.params.map((param) => ({
            ...param,
            type: substitute(param.type, bindings),
          })),
          returnType: substitute(method.returnType, bindings),
        };
        const implement =
          info.kind === 'interface'
            ? !this.hasDefaultBody(info, method)
            : method.isAbstract;
        const label = `${access} ${typeString(resolved.returnType)} ${method.name}`;
        const owner = simpleName(info.name);
        items.push({
          label,
          tail: `${methodTail(resolved.params)} {...}`,
          type: owner,
          kind: implement ? 'implement' : 'override',
          insert: this.stub(resolved, implement, '', access),
          snippet: true,
          group: 0,
          imports: this.stubImports(resolved),
          filter: method.name,
        });
        if (
          cls.kind !== 'enum' &&
          ['equals', 'hashCode', 'toString'].includes(method.name)
        ) {
          const wizard = this.wizardMembers(cls, method.name, instanceFields);
          items.push({
            label,
            tail: `${methodTail(resolved.params)} (generate via wizard)`,
            type: owner,
            kind: implement ? 'implement' : 'override',
            insert: wizard.text,
            snippet: true,
            group: 0,
            imports: wizard.imports,
            filter: method.name,
          });
        }
      }
    }
    items.forEach((item, index) => {
      // After "public " the text matches without the modifiers already written, from its start.
      const text = present.size
        ? item.label.replace(/^(public|protected) /, '')
        : item.label;
      const byName = matchRank(this.prefix, item.filter!) ?? 99;
      const byText = matchRank(this.prefix, text) ?? 99;
      if (present.size && Math.min(byName, byText) >= 3) return;
      // IntelliJ also matches " @Override public int getCount" (from the middle only).
      const whole = ` @Override ${text}`;
      const byAnnotated = present.size
        ? 99
        : (matchRank(this.prefix, whole) ?? 99);
      const best = Math.min(byName, byText, byAnnotated);
      const filter =
        best === byName ? item.filter! : best === byText ? text : whole;
      const insert = annotated
        ? item.insert.replace(/^@Override\n/, '')
        : item.insert;
      this.add(
        { ...item, insert, from, group: 1 + index * 0.001, filter },
        filter,
      );
    });
  }

  /** What IntelliJ's wizards write: toString from the fields, equals with hashCode. */
  wizardMembers(cls: ClassDecl, name: string, fields: FieldDecl[]) {
    const simple = simpleName(cls.name);
    if (name === 'toString') {
      const lines = fields.map(
        (field, index) =>
          '\t\t\t"' +
          (index ? ', ' : '') +
          field.name +
          '=" + ' +
          field.name +
          ' +',
      );
      return {
        text: [
          '@Override',
          'public String toString() {',
          '\treturn "' + simple + '{" +',
          ...lines,
          "\t\t\t'}';",
          '}$0',
        ].join('\n'),
        imports: undefined,
      };
    }
    const other = simple.charAt(0).toLowerCase() + simple.slice(1);
    const comparisons = fields.map((field) =>
      isPrimitive(field.type)
        ? `${field.name} == ${other}.${field.name}`
        : `Objects.equals(${field.name}, ${other}.${field.name})`,
    );
    const usesObjects = fields.length > 0;
    return {
      text: [
        '@Override',
        'public boolean equals(Object o) {',
        '\tif (o == null || getClass() != o.getClass()) return false;',
        `\t${simple} ${other} = (${simple}) o;`,
        `\treturn ${comparisons.length ? comparisons.join(' && ') : 'true'};`,
        '}',
        '',
        '@Override',
        'public int hashCode() {',
        `\treturn ${fields.length ? `Objects.hash(${fields.map(({ name }) => name).join(', ')})` : '0'};`,
        '}$0',
      ].join('\n'),
      imports: usesObjects ? ['java.util.Objects'] : undefined,
    };
  }

  /** JDK interfaces only declare default methods beside their abstract one in this model. */
  hasDefaultBody(info: ClassInfo, method: MethodInfo) {
    if (!info.qualified.startsWith('java.')) return !method.isAbstract;
    const abstractMethods: Record<string, string[]> = {
      Comparable: ['compareTo'],
      Comparator: ['compare'],
      Iterable: ['iterator'],
      Runnable: ['run'],
      Iterator: ['hasNext', 'next'],
      AutoCloseable: ['close'],
      CharSequence: ['length', 'charAt', 'subSequence'],
      Function: ['apply'],
      BiFunction: ['apply'],
      Supplier: ['get'],
      Consumer: ['accept'],
      BiConsumer: ['accept'],
      Predicate: ['test'],
      BiPredicate: ['test'],
      IntFunction: ['apply'],
      IntPredicate: ['test'],
      IntUnaryOperator: ['applyAsInt'],
      IntBinaryOperator: ['applyAsInt'],
      ToIntFunction: ['applyAsInt'],
      Collection: ['size', 'iterator'],
      List: ['get', 'size'],
      Map: ['entrySet'],
      'Map.Entry': ['getKey', 'getValue'],
    };
    const required = abstractMethods[info.name];
    return required ? !required.includes(method.name) : true;
  }

  stubImports(...methods: MethodInfo[]) {
    return this.importsOf(
      ...methods.flatMap(({ returnType, params, throws = [] }) => [
        returnType,
        ...params.map(({ type }) => type),
        ...throws,
      ]),
    );
  }

  // ---------------------------------------------------------------- statements and expressions

  /** The type the code at the cursor should have, when it is clear (=, return, arguments). */
  expectedType(before: number): JType | undefined {
    const prev = this.text(before);
    if (prev === 'new') return this.expectedType(before - 1);
    if (prev === '=') {
      const target = this.tokens[before - 1];
      if (target?.kind === 'ident') {
        this.expectedName = target.text;
        // T name = …
        const declared = this.declaredTypeBefore(before - 1);
        if (declared) return declared;
        const inferred = inferChain(
          this.ctx,
          chainStart(this.tokens, before),
          before,
        );
        return inferred?.kind === 'value' ? inferred.type : undefined;
      }
      if (this.text(before - 1) === ']') {
        const inferred = inferChain(
          this.ctx,
          chainStart(this.tokens, before),
          before,
        );
        return inferred?.kind === 'value' ? inferred.type : undefined;
      }
      return undefined;
    }
    if (prev === 'return') {
      const method = methodAt(this.model, this.offset);
      const inLambda = this.model.locals.some(
        (local) =>
          local.kind === 'lambda' &&
          local.from <= this.offset &&
          this.offset <= local.to,
      );
      return method && !method.isConstructor && !inLambda
        ? method.returnType
        : undefined;
    }
    if (prev === '(' || prev === ',') {
      const open = prev === '(' ? before : this.unclosedParen(before);
      if (open < 0) return undefined;
      const callee = this.text(open - 1);
      if (callee === 'if' || callee === 'while') return simpleType('boolean');
      if (this.tokens[open - 1]?.kind !== 'ident') return undefined;
      let argIndex = 0;
      let depth = 0;
      for (let j = open + 1; j <= before; j++) {
        const text = this.text(j);
        if (text === '(' || text === '[' || text === '{') depth++;
        else if (text === ')' || text === ']' || text === '}') depth--;
        else if (text === ',' && depth === 0) argIndex++;
      }
      const call = resolveCall({ ...this.ctx, offset: this.offset }, open - 1);
      const param =
        call?.method.params[Math.min(argIndex, call.method.params.length - 1)];
      if (!param) return undefined;
      this.expectedName = param.name;
      this.expectedAt = { open, argIndex };
      const alternatives = new Map<string, JType>();
      for (const candidate of call!.candidates) {
        const at =
          candidate.params[Math.min(argIndex, candidate.params.length - 1)];
        if (!at || (argIndex >= candidate.params.length && !at.varargs))
          continue;
        alternatives.set(typeString(at.type), at.type);
      }
      this.expectedAlternatives = [...alternatives.values()];
      return argIndex >= call!.method.params.length - 1 &&
        param.type.dims > 0 &&
        call!.method.params.length - 1 < argIndex
        ? { ...param.type, dims: param.type.dims - 1 }
        : param.type;
    }
    if (['&&', '||', '!'].includes(prev ?? '')) return simpleType('boolean');
    return undefined;
  }

  /** "Type name" just before index (the name's index), as in a declaration. */
  declaredTypeBefore(nameIndex: number): JType | undefined {
    const local = this.model.locals.find(
      ({ nameStart }) => nameStart === this.tokens[nameIndex]!.start,
    );
    if (local) return local.type ?? undefined;
    const cls = classAt(this.model, this.offset);
    const field = cls?.declaredFields.find(
      ({ nameStart }) => nameStart === this.tokens[nameIndex]!.start,
    );
    return field?.type;
  }

  /** Whether a value of type fits expected: widening, boxing, subtyping, equal type arguments. */
  assignable(type: JType, expected: JType): boolean {
    if (expected.name === 'var') return true;
    if (type.dims !== expected.dims)
      return expected.name === 'Object' && expected.dims === 0;
    const unboxedName = (value: JType) =>
      isPrimitive(value) ? value.name : unboxedNames[simpleName(value.name)];
    if (isPrimitive(expected)) {
      const from = type.dims === 0 ? unboxedName(type) : undefined;
      return !!from && widens(from, expected.name);
    }
    if (isPrimitive(type)) type = boxed(type);
    if (simpleName(type.name) === simpleName(expected.name))
      return this.argumentsFit(type, expected);
    if (expected.name === 'Object' && expected.dims === 0) return true;
    const ancestor = this.universe.asSuper(type, expected.name, this.offset);
    return !!ancestor && this.argumentsFit(ancestor, expected);
  }

  /** List<Integer> is not a List<String>; raw types, wildcards and type variables fit. */
  argumentsFit(value: JType, target: JType): boolean {
    if (
      !value.args.length ||
      !target.args.length ||
      value.args.length !== target.args.length
    )
      return true;
    return value.args.every((arg, i) => {
      const wanted = target.args[i]!;
      if (wanted.wildcard || arg.wildcard) return true;
      if (!isPrimitive(arg) && !this.universe.resolve(arg.name, this.offset))
        return true;
      if (
        !isPrimitive(wanted) &&
        !this.universe.resolve(wanted.name, this.offset)
      )
        return true;
      return (
        simpleName(arg.name) === simpleName(wanted.name) &&
        arg.dims === wanted.dims &&
        this.argumentsFit(arg, wanted)
      );
    });
  }

  expectedBonus(type: JType | undefined) {
    if (!this.expected || !type) return 0;
    if (type.name === 'void' && type.dims === 0) return 0.3;
    return this.assignable(type, this.expected) ? -3 : 0;
  }

  /** Statement start, expression, or right after a complete expression. */
  codePosition():
    'statement' | 'expression' | 'after' | 'forInit' | 'resource' {
    const prev = this.text(this.k - 1);
    const prevToken = this.tokens[this.k - 1];
    if (prev === undefined || prev === '{' || prev === '}' || prev === ';') {
      const open = this.unclosedParen(this.k - 1);
      if (open >= 0 && this.text(open - 1) === 'for')
        return prev === ';' ? 'expression' : 'forInit';
      if (prev === '{' && this.text(this.k - 2) === '=') return 'expression';
      if (prev === '{' && this.text(this.k - 2) === ']') return 'expression';
      return 'statement';
    }
    if (prev === 'else' || prev === 'do') return 'statement';
    if (prev === ')' && this.isControlHeaderEnd(this.k - 1)) return 'statement';
    if (prev === ':' && this.isCaseOrLabel(this.k - 1)) return 'statement';
    if (prev === '->' && this.isSwitchRule(this.k - 1)) return 'statement';
    if (prev === '(') {
      const before = this.text(this.k - 2);
      if (before === 'for') return 'forInit';
      if (before === 'try') return 'resource';
    }
    if (prev === ')' && this.isCastEnd(this.k - 1)) return 'expression';
    if (
      prevToken &&
      (prevToken.kind === 'ident' ||
        prevToken.kind === 'number' ||
        prevToken.kind === 'string' ||
        prevToken.kind === 'char' ||
        prev === ')' ||
        prev === ']' ||
        ['this', 'null', 'true', 'false'].includes(prev))
    ) {
      return 'after';
    }
    return 'expression';
  }

  /** The ")" closes a cast: (double) |, (List<String>) |. */
  isCastEnd(close: number) {
    const open = this.openerOfParen(close);
    const before = this.tokens[open - 1];
    if (
      open < 0 ||
      (before &&
        (['>', ']', ')', '@'].includes(before.text) ||
          ['ident', 'string', 'number', 'char'].includes(before.kind) ||
          (before.kind === 'keyword' &&
            ![
              'return',
              'case',
              'throw',
              'yield',
              'else',
              'do',
              'assert',
            ].includes(before.text))))
    )
      return false;
    if (readType(this.tokens, open + 1)?.next !== close) return false;
    const only = this.tokens[open + 1]!;
    if (close !== open + 2 || only.kind !== 'ident') return true;
    // One name in brackets may be a variable: then nothing is cast.
    return (
      !localsAt(this.model, this.offset).some(
        ({ name }) => name === only.text,
      ) &&
      !(
        this.universe
          .ownClasses()
          .some(({ declaredFields }) =>
            declaredFields.some(({ name }) => name === only.text),
          ) && !/^[A-Z]/.test(only.text)
      ) &&
      (!!this.universe.resolve(only.text, this.offset) ||
        !!this.universe.typeVariable(only.text, this.offset))
    );
  }

  isSwitchRule(arrow: number) {
    for (let j = arrow - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === 'case' || text === 'default') return true;
      if (
        text === ';' ||
        text === '{' ||
        text === '}' ||
        text === '(' ||
        text === ')' ||
        text === '->'
      )
        return false;
    }
    return false;
  }

  /** Whether the cursor is inside a loop body, or a switch (for break). */
  enclosingStatements() {
    let loop = false;
    let switchBlock = false;
    let directSwitch = false;
    let switchExpression = false;
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{') {
        if (depth > 0) {
          depth--;
          continue;
        }
        const header =
          this.text(j - 1) === ')'
            ? this.text(this.openerOfParen(j - 1) - 1)
            : this.text(j - 1);
        if (header === 'for' || header === 'while' || header === 'do')
          loop = true;
        if (header === 'switch') {
          switchBlock = true;
          if (!directSwitch && !loop) directSwitch = this.isDirectlyIn(j);
          const before = this.text(this.openerOfParen(j - 1) - 2);
          if (
            before !== undefined &&
            !['{', '}', ';', ':', '->', 'else'].includes(before) &&
            !(
              before === ')' &&
              this.isControlHeaderEnd(this.openerOfParen(j - 1) - 2)
            )
          )
            switchExpression = true;
        }
        const cls = classAt(this.model, this.tokens[j]!.start + 1);
        if (cls && cls.bodyStart === this.tokens[j]!.start) break;
      }
    }
    // A braceless loop body: for (…) | or while (…) |.
    const prev = this.text(this.k - 1);
    if (prev === ')' && this.isControlHeaderEnd(this.k - 1)) {
      const header = this.text(this.openerOfParen(this.k - 1) - 1);
      if (header === 'for' || header === 'while') loop = true;
    }
    return { loop, switchBlock, directSwitch, switchExpression };
  }

  /** Whether "{" at index is the innermost block around the cursor. */
  isDirectlyIn(open: number) {
    let depth = 0;
    for (let j = this.k - 1; j > open; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{') {
        if (depth === 0) return false;
        depth--;
      }
    }
    return true;
  }

  /** The block before the cursor ends an if (for else) or a try/catch (for catch/finally). */
  /** The token after the word at the cursor. */
  nextToken() {
    return this.tokens.find((token) => token.start >= this.wordEnd);
  }

  /** Nothing follows the statement at the cursor in its block (IntelliJ's isLastStatement). */
  isLastStatement() {
    return this.nextToken()?.text === '}';
  }

  /** The "{" of the innermost block around the cursor. */
  innermostBlock() {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{' && depth-- === 0) return j;
    }
    return -1;
  }

  /** The cursor is directly in a void method's (or a void lambda's) body. */
  topLevelInVoidBody(voidMethod: boolean) {
    const open = this.innermostBlock();
    if (open < 0) return false;
    if (this.text(open - 1) === '->') return this.isVoidLambda(open - 1);
    const method = methodAt(this.model, this.offset);
    return (
      !!method &&
      method.bodyStart === this.tokens[open]!.start &&
      (voidMethod || method.isConstructor)
    );
  }

  /** The indentation of the line the cursor is on. */
  lineIndent() {
    const lineStart = this.source.lastIndexOf('\n', this.offset - 1) + 1;
    return /^[ \t]*/.exec(this.source.slice(lineStart))![0];
  }

  /** How the innermost switch writes its cases: "->" rules (also when it has none yet) or ":". */
  switchStyle(): '->' | ':' {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{' && depth-- === 0) {
        let nested = 0;
        for (let i = j + 1; i < this.tokens.length; i++) {
          const inner = this.text(i);
          if (inner === '{' || inner === '(') nested++;
          else if (inner === '}' || inner === ')') {
            if (nested-- === 0) break;
          } else if (
            nested === 0 &&
            (inner === 'case' || inner === 'default')
          ) {
            for (let k = i + 1; k < this.tokens.length; k++) {
              if (this.text(k) === '->') return '->';
              if (this.text(k) === ':') return ':';
              if (this.text(k) === ';' || this.text(k) === '{') break;
            }
          }
        }
        return '->';
      }
    }
    return '->';
  }

  /** The innermost switch is written with rules (case X ->), not labels. */
  switchUsesArrows() {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{') {
        if (depth-- === 0) {
          for (let i = j + 1; i < this.k; i++) {
            if (this.text(i) === '->') return true;
            if (this.text(i) === ':') return false;
          }
          return false;
        }
      }
    }
    return false;
  }

  /** A lambda (its "->" at arrow) passed where nothing is returned: forEach, ifPresent… */
  isVoidLambda(arrow: number) {
    let depth = 0;
    for (let j = arrow - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')' || text === ']') depth++;
      else if (text === '(' || text === '[') {
        if (depth-- > 0) continue;
        const callee = this.text(j - 1);
        return [
          'forEach',
          'forEachOrdered',
          'forEachRemaining',
          'ifPresent',
          'ifPresentOrElse',
          'peek',
          'thenAccept',
          'execute',
          'run',
          'accept',
          'onClose',
        ].includes(callee ?? '');
      } else if (depth === 0 && (text === ';' || text === '{' || text === '}'))
        return false;
    }
    return false;
  }

  /** The cursor is among a method call's arguments. */
  insideCall() {
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')' || text === ']' || text === '}') depth++;
      else if (text === '(' || text === '[' || text === '{') {
        if (depth-- > 0) continue;
        if (text !== '(') return false;
        const callee = this.tokens[j - 1];
        if (!callee) return false;
        if (callee.kind === 'ident') return true;
        if (callee.text === '>') return true;
        return false;
      } else if (depth === 0 && text === ';') return false;
    }
    return false;
  }

  /** The block just before the cursor: an if, a try still needing catch, or a try that has one. */
  previousBlock(): 'if' | 'try' | 'catch' | undefined {
    if (this.text(this.k - 1) !== '}') return undefined;
    let depth = 0;
    for (let j = this.k - 1; j >= 0; j--) {
      const text = this.text(j);
      if (text === '}') depth++;
      else if (text === '{' && --depth === 0) {
        const before = this.text(j - 1);
        if (before === 'try' || before === 'finally')
          return before === 'try' ? 'try' : undefined;
        if (before === ')') {
          const header = this.text(this.openerOfParen(j - 1) - 1);
          if (header === 'if') return 'if';
          if (header === 'catch' || header === 'try') return 'catch';
        }
        return undefined;
      }
    }
    return undefined;
  }

  code(cls: ClassDecl) {
    const position = this.codePosition();
    const method = methodAt(this.model, this.offset);
    const staticContext = !!method?.isStatic;
    const voidMethod =
      !!method &&
      !method.isConstructor &&
      method.returnType.name === 'void' &&
      method.returnType.dims === 0 &&
      !this.model.locals.some(
        (local) =>
          local.kind === 'lambda' &&
          local.from <= this.offset &&
          this.offset <= local.to,
      );
    if (position === 'after') {
      this.context = 'afterExpression';
      this.addKeyword('instanceof', 0);
      return;
    }
    this.context =
      position === 'statement' ||
      position === 'forInit' ||
      position === 'resource'
        ? 'statement'
        : 'expression';
    this.statementCall = position === 'statement';
    this.expected =
      position === 'expression' ? this.expectedType(this.k - 1) : undefined;
    const prevText = this.text(this.k - 1);
    // A void lambda's expression body expects void: IntelliJ puts void methods first there.
    if (prevText === '->' && this.isVoidLambda(this.k - 1))
      this.expected = simpleType('void');
    this.valueContext =
      position === 'expression' &&
      (prevText !== '->' || !this.isVoidLambda(this.k - 1));
    const insideCall = this.insideCall();
    const inCallArgument = (prevText === '(' || prevText === ',') && insideCall;
    const expectsBoolean = this.expectedTypes().some(
      (expected) =>
        ['boolean', 'Boolean'].includes(expected.name) && expected.dims === 0,
    );
    let catchOnly: number | undefined;
    const receivers: { name: string; type: JType; near: number }[] = [];
    const keywordWeight = (keyword: string, kind: number = Kind.normal) => {
      const expected =
        this.expected && (keyword === 'new' || keyword === 'null') ? 1 : 2;
      if (
        inCallArgument &&
        (primitiveKeywords.includes(keyword) || keyword === 'void')
      )
        kind = Kind.improbableKeyword;
      if ((keyword === 'true' || keyword === 'false') && expectsBoolean)
        kind = Kind.probableKeyword;
      return this.weight(kind, expected, Near.keyword, { name: keyword });
    };
    if (position === 'statement') {
      const { loop, switchBlock, directSwitch, switchExpression } =
        this.enclosingStatements();
      const previous = this.previousBlock();
      if (previous === 'try') {
        // A try with neither catch nor finally takes only those (and live templates).
        for (const keyword of ['catch', 'finally'])
          this.addKeyword(
            keyword,
            keywordWeight(keyword, Kind.probableKeyword),
          );
        const indent = this.lineIndent();
        for (const exception of ['Exception', 'RuntimeException'])
          this.add({
            label: 'catch',
            tail: ` (${exception} e)`,
            kind: 'keyword',
            insert: `catch (${exception} e) {\n${indent}    throw new RuntimeException(e);\n${indent}}`,
            group: keywordWeight('catch', Kind.probableKeyword) + 1,
            bold: true,
            filter: 'catch',
          });
        catchOnly = this.items.length;
      }
      if (directSwitch) {
        // IntelliJ offers case null on a switch over a reference type.
        const selector = this.switchSelector();
        if (selector && !isPrimitive(selector)) {
          const rules = this.switchUsesArrows();
          for (const label of ['null', 'null, default'])
            this.add({
              label: 'case ',
              tail: label,
              kind: 'keyword',
              insert: `case ${label}${rules ? ' -> ' : ':'}`,
              group: keywordWeight('case') + 1,
              bold: true,
              filter: 'case',
            });
        }
      }
      const last = this.isLastStatement();
      const topLevelVoid = last && this.topLevelInVoidBody(voidMethod);
      const keywords = [
        'assert',
        'class',
        'do',
        'final',
        'for',
        'if',
        'interface',
        'enum',
        'record',
        'new',
        'return',
        'switch',
        'synchronized',
        'throw',
        'try',
        'var',
        'void',
        'while',
        ...primitiveKeywords,
      ];
      keywords.push('this', 'super');
      if (loop || switchBlock) keywords.push('break');
      if (loop) keywords.push('continue');
      if (directSwitch) keywords.push('case', 'default');
      if (switchExpression) keywords.push('yield');
      if (previous === 'if') keywords.push('else');
      if (previous === 'catch') keywords.push('catch', 'finally');
      const arrows = directSwitch && this.switchStyle() === '->';
      for (const keyword of keywords) {
        if (keyword === 'default' && directSwitch) {
          this.add({
            label: 'default',
            kind: 'keyword',
            insert: arrows ? 'default -> ' : 'default:',
            group: keywordWeight('default'),
            bold: true,
            filter: 'default',
          });
          continue;
        }
        const probable =
          keyword === 'else' ||
          keyword === 'catch' ||
          keyword === 'finally' ||
          (keyword === 'return' && last && !topLevelVoid) ||
          ((keyword === 'break' || keyword === 'continue') && loop && last);
        this.addKeyword(
          keyword,
          keywordWeight(keyword, probable ? Kind.probableKeyword : Kind.normal),
          voidMethod,
        );
      }
      this.add({
        label: 'abstract class',
        kind: 'keyword',
        insert: 'abstract class ',
        group: this.weight(Kind.normal, 2, Near.last),
        bold: true,
        filter: 'abstract',
      });
    } else if (position === 'forInit' || position === 'resource') {
      for (const keyword of [
        'final',
        'var',
        ...primitiveKeywords,
        'new',
        'null',
      ])
        this.addKeyword(keyword, keywordWeight(keyword));
    } else {
      const keywords = ['new', 'null', 'switch', ...primitiveKeywords, 'void'];
      // true and false only where a value of a type that takes them is expected.
      if (
        this.expected &&
        this.expected.name !== 'void' &&
        (!isPrimitive(this.expected) || this.expected.name === 'boolean')
      )
        keywords.push('true', 'false');
      keywords.push('this', 'super');
      for (const keyword of keywords)
        this.addKeyword(keyword, keywordWeight(keyword));
      if (this.text(this.k - 1) === 'return' && voidMethod)
        this.items.length = 0;
    }
    // Locals and parameters.
    const locals = localsAt(this.model, this.offset);
    const variables: TemplateVariable[] = [];
    const order = (local: (typeof locals)[number]) =>
      local.kind === 'param' ? local.nameStart : -local.nameStart;
    for (const local of [...locals].sort(
      (a, b) =>
        Number(a.kind === 'param') - Number(b.kind === 'param') ||
        order(a) - order(b),
    )) {
      if (local.nameStart >= this.prefixStart && local.nameStart < this.wordEnd)
        continue;
      if (
        local.source &&
        local.kind === 'local' &&
        this.offset > local.nameStart &&
        this.offset <=
          (this.tokens[local.source[1]]?.start ?? this.source.length)
      )
        continue;
      const type = localType(this.ctx, local);
      if (type) receivers.push({ name: local.name, type, near: Near.local });
      this.add({
        label: local.name,
        type: type ? typeString(type) : undefined,
        kind: local.kind === 'param' ? 'parameter' : 'variable',
        insert: local.name,
        group: this.weight(
          this.variableKind(type),
          this.expectedMatch(type),
          Near.local,
          { name: local.name },
        ),
      });
      variables.push(this.templateVariable(local.name, type));
    }
    // Members of the enclosing classes (this, then outer classes).
    const seenMethods = new Set<string>();
    const seenFields = new Set<string>(locals.map(({ name }) => name));
    let level = 0;
    for (
      let current: ClassDecl | undefined = cls;
      current;
      current = current.outer, level++
    ) {
      const self = simpleType(
        current.name,
        current.typeParams.map(({ name }) => simpleType(name)),
      );
      const { fields, methods } = this.universe.members(self, this.offset);
      const onlyStatic = staticContext && level === 0;
      for (const field of fields) {
        if (seenFields.has(field.name) || (onlyStatic && !field.isStatic))
          continue;
        seenFields.add(field.name);
        if (level === 0)
          receivers.push({
            name: field.name,
            type: field.type,
            near: Near.own,
          });
        this.addField(
          field,
          this.memberWeight(field, field.type, current.name, true) +
            level * 0.1,
          {
            bold: field.declaring.name === current.name,
          },
        );
      }
      for (const method of methods) {
        const key = `${method.name}${methodTail(method.params)}`;
        if (seenMethods.has(key) || (onlyStatic && !method.isStatic)) continue;
        seenMethods.add(key);
        // IntelliJ's recursion weigher: the method being written goes last.
        const recursive =
          level === 0 &&
          !insideCall &&
          !!method &&
          !!methodAt(this.model, this.offset) &&
          methodAt(this.model, this.offset)!.name === method.name &&
          simpleName(method.declaring.name) === simpleName(current.name);
        this.addMethod(
          method,
          this.memberWeight(method, method.returnType, current.name, false, {
            recursive,
          }) +
            level * 0.1,
          {
            bold: method.declaring.name === current.name,
          },
        );
      }
    }
    // IntelliJ's chains (SlowerTypeConversions): when nothing typed so far fits the expected
    // type, a variable's members that do (int n = list.get(0), nums.length, nums[i]).
    const expected = this.expected;
    const fitsTyped = (name: string, type: JType | undefined) =>
      !!type &&
      matchRank(this.prefix, name) !== undefined &&
      this.expectedMatch(type) === 0;
    if (
      this.prefix &&
      position === 'expression' &&
      expected &&
      this.expectedAlternatives.length <= 1 &&
      !(expected.name === 'Object' && expected.dims === 0) &&
      !receivers.some(({ name, type }) => fitsTyped(name, type)) &&
      !this.items.some(
        (item) =>
          (item.kind === 'method' ||
            item.kind === 'field' ||
            item.kind === 'constant') &&
          item.group % 10000 < 1000,
      )
    ) {
      const chain = (
        label: string,
        type: JType,
        near: number,
        member: string,
        params?: Param[],
      ) =>
        this.add(
          {
            label,
            tail: params ? methodTail(params) : undefined,
            type: typeString(type),
            kind: params ? 'method' : 'field',
            insert: !params
              ? label
              : params.length
                ? `${label}($0)`
                : `${label}()`,
            snippet: !!params?.length,
            parameterHints: !!params?.length,
            group: this.weight(Kind.basicChain, 0, near, { name: member }),
            filter: label,
          },
          label,
        );
      for (const { name, type, near } of receivers) {
        // A variable that already fits needs no conversion.
        if (
          isPrimitive(type) ||
          simpleName(type.name) === 'String' ||
          this.assignable(type, expected)
        )
          continue;
        if (type.dims > 0) {
          if (this.assignable(simpleType('int'), expected))
            chain(`${name}.length`, simpleType('int'), near, 'length');
          const element = { ...type, dims: type.dims - 1 };
          if (this.assignable(element, expected))
            this.add({
              label: `${name}[...]`,
              type: typeString(element),
              kind: 'variable',
              insert: `${name}[$0]`,
              snippet: true,
              group: this.weight(Kind.variable, 2, Near.inherited, { name }),
              filter: name,
            });
          continue;
        }
        for (const member of this.universe.members(type, this.offset).methods) {
          if (member.isStatic || member.declaring.name === 'Object') continue;
          if (member.name === 'toArray' && member.params.length === 1) continue;
          const result = member.returnType;
          if (
            (result.name === 'void' && result.dims === 0) ||
            !this.assignable(result, expected)
          )
            continue;
          chain(
            `${name}.${member.name}`,
            result,
            near,
            member.name,
            member.params,
          );
        }
      }
    }
    if (position === 'expression' && expected)
      this.expectedTypeMembers(expected);
    this.staticImports();
    // Classes: a class whose values fit the expected type (Integer for int) first.
    for (const entry of this.allClasses()) {
      const fits =
        !!this.expected &&
        this.expected.dims === 0 &&
        (isPrimitive(this.expected)
          ? this.assignable(simpleType(entry.simple), this.expected)
          : simpleName(this.expected.name) === entry.simple &&
            this.expected.name !== 'Object');
      this.addClass(
        entry,
        this.weight(
          fits ? Kind.verySuitableClass : Kind.suitableClass,
          2,
          Near.local,
        ),
      );
    }
    for (const name of typeParamsAt(this.model, this.offset)) {
      this.add({
        label: name,
        kind: 'typeParameter',
        insert: name,
        group: this.weight(Kind.suitableClass, 2, Near.local) - 0.5,
      });
    }
    if (catchOnly !== undefined) this.items.length = catchOnly;
    // Live templates; a lambda's expression body takes statement templates too.
    const scope: TemplateScope =
      position === 'statement' || prevText === '->'
        ? 'statement'
        : 'expression';
    if (position === 'statement' || position === 'expression') {
      const taken = new Set(locals.map(({ name }) => name));
      // Fields count for templates after the locals (iter over a field list).
      for (const { name, type } of receivers)
        if (!variables.some((variable) => variable.name === name))
          variables.push(this.templateVariable(name, type));
      for (const item of liveTemplates({
        afterIf: this.previousBlock() === 'if',
        lambda: position !== 'statement' && prevText === '->',
        ...this.writing,
        scope,
        variables,
        className: simpleName(cls.name),
        methodName:
          method && !method.isConstructor
            ? method.name
            : method?.isConstructor
              ? simpleName(cls.name)
              : undefined,
        params: method?.params.map(({ name }) => name) ?? [],
        taken,
      })) {
        this.add(item);
      }
    }
  }

  /** What a live template needs to know about a variable in scope. */
  templateVariable(name: string, type: JType | undefined): TemplateVariable {
    const element = type
      ? iteratedType(this.universe, type, this.offset)
      : undefined;
    const supers = new Set<string>();
    let mapTypes: [JType, JType] | undefined;
    if (type && type.dims === 0 && !isPrimitive(type)) {
      for (const { info } of this.universe.ancestors(type, this.offset))
        supers.add(simpleName(info.name));
      const map = this.universe.asSuper(type, 'Map', this.offset);
      if (map?.args.length === 2) mapTypes = [map.args[0]!, map.args[1]!];
    }
    const source =
      (type && this.universe.asSuper(type, 'Iterator', this.offset)) ??
      (type && this.universe.asSuper(type, 'Enumeration', this.offset));
    return {
      name,
      type,
      element,
      isIterable: !!element,
      isList: supers.has('List'),
      supers,
      mapTypes,
      next:
        source?.args[0] && !source.args[0].wildcard
          ? source.args[0]
          : undefined,
    };
  }

  /**
   * For a collection type expected (List<String> names = …), IntelliJ offers its static
   * factories (List.of, List.copyOf) and the usual implementation's constructors
   * (new ArrayList<>()).
   */
  expectedTypeMembers(expected: JType) {
    if (expected.dims > 0 || isPrimitive(expected)) return;
    const owner = this.universe.resolve(expected.name, this.offset);
    if (!owner || !owner.qualified.startsWith('java.util.')) return;
    const ownerName = simpleName(owner.name);
    const reference = this.classReference({
      simple: ownerName,
      qualified: owner.qualified,
      pkg: owner.pkg,
      info: owner,
      kind: classKind(owner),
      own: false,
    });
    for (const method of this.universe.members(
      simpleType(owner.name),
      this.offset,
    ).methods) {
      if (
        !method.isStatic ||
        simpleName(method.declaring.name) !== ownerName ||
        simpleName(method.returnType.name) !== ownerName
      )
        continue;
      const qualified = `${reference.text}.${method.name}`;
      const byName = matchRank(this.prefix, method.name) ?? 99;
      const byQualified = matchRank(this.prefix, qualified) ?? 99;
      this.add(
        {
          label: qualified,
          tail: `${methodTail(method.params)} (${owner.pkg})`,
          type: typeString(method.returnType),
          kind: 'method',
          insert: method.params.length ? `${qualified}($0)` : `${qualified}()`,
          snippet: method.params.length > 0,
          parameterHints: method.params.length > 0,
          imports: reference.imports,
          group: this.weight(Kind.expectedTypeMethod, 0, Near.local, {
            name: method.name,
          }),
          isStatic: true,
          filter: byName <= byQualified ? method.name : qualified,
        },
        byName <= byQualified ? method.name : qualified,
      );
    }
    const implementation = defaultImplementations[ownerName];
    const info = implementation
      ? this.universe.resolve(implementation, this.offset)
      : undefined;
    if (!info) return;
    const entry = this.allClasses().find(
      ({ qualified }) => qualified === info.qualified,
    );
    const target = entry
      ? this.classReference(entry)
      : { text: implementation! };
    // The implementation's type arguments are the expected type's (ArrayList<E> for List<String>).
    const bindings = bindingsFor(info, expected);
    for (const declared of this.universe
      .constructors(info)
      .sort((a, b) => a.length - b.length)) {
      const params = declared.map((param) => ({
        ...param,
        type: substitute(param.type, bindings),
      }));
      const label = `new ${target.text}`;
      this.add(
        {
          label,
          tail: `<>${methodTail(params)}`,
          kind: 'constructor',
          insert: params.length ? `${label}<>($0)` : `${label}<>()`,
          snippet: params.length > 0,
          parameterHints: params.length > 0,
          imports: target.imports,
          group: this.weight(Kind.verySuitableClass, 2, Near.local) - 1,
          filter: label,
        },
        label,
      );
    }
  }

  staticImports() {
    for (const declaration of this.model.imports.filter(
      ({ isStatic }) => isStatic,
    )) {
      const ownerName = declaration.isWildcard
        ? declaration.name
        : declaration.name.slice(0, declaration.name.lastIndexOf('.'));
      const member = declaration.isWildcard
        ? undefined
        : declaration.name.slice(declaration.name.lastIndexOf('.') + 1);
      const owner =
        this.universe.resolve(ownerName) ?? jdkClass(simpleName(ownerName));
      if (!owner) continue;
      const { fields, methods } = this.universe.members(
        simpleType(owner.name),
        this.offset,
      );
      for (const field of fields) {
        if (field.isStatic && (!member || member === field.name))
          this.addField(
            field,
            this.memberWeight(field, field.type, owner.name, true) -
              Near.own +
              Near.inherited,
          );
      }
      for (const method of methods) {
        if (method.isStatic && (!member || member === method.name))
          this.addMethod(
            method,
            this.memberWeight(method, method.returnType, owner.name, false) -
              Near.own +
              Near.inherited,
          );
      }
    }
  }
}

/**
 * Completion at offset in source, like IntelliJ's basic completion: what the cursor's context
 * allows (keywords, members of the qualifier's type, locals, classes with auto-import, live
 * and postfix templates, overrides, getters and setters, names for new variables).
 */
export function complete(
  source: string,
  offset: number,
  project: FileModel[] = [],
): CompletionResult {
  return new Engine(source, offset, project).run();
}

/** Parameter info for the call around offset. */
export function signatureAt(
  source: string,
  offset: number,
  project: FileModel[] = [],
) {
  const model = analysis(source);
  const tokens = model.tokens;
  const k = tokens.findIndex((token) => token.start >= offset);
  const last = k < 0 ? tokens.length - 1 : k - 1;
  let depth = 0;
  let argIndex = 0;
  for (let j = last; j >= 0; j--) {
    const text = tokens[j]!.text;
    if (text === ')' || text === ']' || text === '}') depth++;
    else if (text === '[' || text === '{') {
      if (depth === 0) return undefined;
      depth--;
    } else if (text === '(') {
      if (depth > 0) {
        depth--;
        continue;
      }
      const callee = tokens[j - 1];
      if (
        !callee ||
        (callee.kind !== 'ident' &&
          callee.text !== 'this' &&
          callee.text !== 'super')
      )
        return undefined;
      const universe = new Universe(model, project);
      const ctx: InferContext = { model, universe, offset };
      if (
        tokens[j - 2]?.text === 'new' ||
        (callee.kind === 'ident' && tokens[j - 2]?.text === '>')
      ) {
        const name =
          tokens[j - 2]?.text === 'new'
            ? callee.text
            : tokens[j - 2]?.text === '>'
              ? undefined
              : callee.text;
        const info = name ? universe.resolve(name, offset) : undefined;
        if (!info) return undefined;
        return {
          signatures: universe.constructors(info).map((params) => ({
            label: `${simpleName(info.name)}${methodTail(params)}`,
            params,
          })),
          active: Math.max(
            0,
            info.constructors.findIndex((params) => params.length > argIndex),
          ),
          argIndex,
        };
      }
      const call = resolveCall(ctx, j - 1);
      if (!call) return undefined;
      const signatures = call.candidates.map((method) => ({
        label: `${method.name}${methodTail(method.params)}`,
        params: method.params,
        returnType: typeString(method.returnType),
      }));
      const chosen = methodTail(call.method.params);
      const active = call.candidates.findIndex(
        (method) => methodTail(method.params) === chosen,
      );
      return { signatures, active: active < 0 ? 0 : active, argIndex };
    } else if (text === ',' && depth === 0) argIndex++;
    else if (text === ';' && depth === 0) return undefined;
  }
  return undefined;
}

export { tokenize, openerClose };
