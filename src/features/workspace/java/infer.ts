/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import {
  classAt,
  localsAt,
  type ClassDecl,
  type MethodDecl,
  type FileModel,
  type LocalVar,
} from './analyzer';
import {
  bindingsFor,
  jdkClass,
  type ClassInfo,
  type FieldInfo,
  type MethodInfo,
} from './jdk';
import type { Token } from './lexer';
import {
  boxed,
  capture,
  elementType,
  expressionTypeArgsEnd,
  isPrimitive,
  readType,
  readTypeArguments,
  simpleName,
  simpleType,
  substitute,
  mentions,
  unboxed,
  type JType,
  unknownType,
} from './types';

/** A member as seen through a concrete type: List<String>.get returns String. */
export type ResolvedMethod = MethodInfo & {
  declaring: ClassInfo;
  /** As its class declares it, before the types of this view were put in. */
  origin?: MethodInfo;
};
export type ResolvedField = FieldInfo & { declaring: ClassInfo };

export type Inferred =
  | { kind: 'value'; type: JType }
  | { kind: 'type'; info: ClassInfo; type: JType };

const objectType = simpleType('Object');

type Ancestor = { info: ClassInfo; type: JType };

/** The method (or constructor) of a class whose body the offset is in. */
const methodAround = (cls: ClassDecl, offset: number) =>
  cls.declaredMethods.find(
    ({ bodyStart, bodyEnd }) => bodyStart < offset && offset <= bodyEnd,
  );
type Members = { methods: ResolvedMethod[]; fields: ResolvedField[] };

/** What has been worked out about types in one place of the file (see Universe.place). */
type Place = {
  ancestors: Map<string, Ancestor[]>;
  /** By the generic methods around the offset, then by type. */
  members: Map<string, Map<string, Members>>;
};

/** Every class the file can name: its own (nested ones too) and the JDK the editor knows. */
export class Universe {
  private own?: ClassDecl[];
  private readonly places = new Map<
    ClassDecl | MethodDecl | undefined,
    Place
  >();
  private twins?: Set<string>;
  /** Own classes by their simple names: of several called Node the place decides (nearest). */
  private bySimple?: Map<string, ClassDecl[]>;
  /** The file each own class is in. */
  private readonly homes = new Map<ClassInfo, FileModel>();
  private readonly imported = new Map<FileModel, Map<string, string>>();
  private shared?: Set<string>;

  /** The other files of the project, for their classes. */
  constructor(
    readonly model: FileModel,
    readonly project: FileModel[] = [],
  ) {}

  /** Classes declared in the file and the project, without anonymous ones (not to be changed). */
  ownClasses(): ClassDecl[] {
    if (!this.own) {
      const files = [this.model, ...this.project];
      for (const file of files)
        for (const cls of file.classes) this.homes.set(cls, file);
      this.own = files
        .flatMap(({ classes }) => classes)
        .filter((cls) => !cls.name.includes('new '));
    }
    return this.own;
  }

  private called(simple: string): ClassDecl[] {
    if (!this.bySimple) {
      this.bySimple = new Map();
      for (const cls of this.ownClasses()) {
        const name = simpleName(cls.name);
        const known = this.bySimple.get(name);
        if (known) known.push(cls);
        else this.bySimple.set(name, [cls]);
      }
    }
    return this.bySimple.get(simple) ?? [];
  }

  /** What a file's import of one class makes a simple name mean: "java.util.List". */
  private importOf(simple: string, file: FileModel): string | undefined {
    let known = this.imported.get(file);
    if (!known) {
      known = new Map(
        file.imports
          .filter(({ isStatic, isWildcard }) => !isStatic && !isWildcard)
          .map(({ name }) => [simpleName(name), name]),
      );
      this.imported.set(file, known);
    }
    return known.get(simple);
  }

  /**
   * The own class a simple name means inside a class of a file (JLS 6.4.1): what the classes
   * around declare or inherit, what the file imports, then the classes of its package.
   */
  private nearest(
    simple: string,
    from: ClassDecl | undefined,
    file: FileModel,
    depth = 0,
  ): ClassDecl | undefined {
    const classes = this.called(simple);
    if (!classes.length || depth > 6) return undefined;
    for (let cls = from; cls; cls = cls.outer) {
      if (simpleName(cls.name) === simple) return cls;
      const nested = this.nestedIn(cls, classes, file, depth);
      if (nested) return nested;
    }
    const full = this.importOf(simple, file);
    if (full) {
      const imported = classes.find(({ qualified }) => qualified === full);
      if (imported) return imported;
      if (/^javax?\./.test(full)) return undefined;
    }
    const pkg = file.packageName ?? '';
    const top = classes.filter(({ outer }) => !outer);
    return (
      top.find((cls) => this.homes.get(cls) === file) ??
      top.find((cls) => cls.pkg === pkg) ??
      classes.find((cls) =>
        file.imports.some(
          ({ isWildcard, name }) =>
            isWildcard &&
            name === cls.qualified.slice(0, cls.qualified.lastIndexOf('.')),
        ),
      )
    );
  }

  /**
   * The own class a simple name means at an offset, as Java looks for it: undefined when no class
   * called so can be named by that name alone there.
   */
  seen(simple: string, offset: number): ClassDecl | undefined {
    const near = this.nearest(simple, this.classFrom(offset), this.model);
    return near && this.twinAt(near, offset);
  }

  /** The class whose names an offset sees: a record's from its header on (JLS 8.5). */
  private classFrom(offset: number): ClassDecl | undefined {
    return (
      this.model.classes
        .filter(
          ({ kind, nameStart, bodyStart }) =>
            kind === 'record' && nameStart < offset && offset <= bodyStart,
        )
        .at(-1) ?? classAt(this.model, offset)
    );
  }

  /** Of the classes of one name, the one a class or a parent of it declares. */
  private nestedIn(
    cls: ClassDecl,
    classes: ClassDecl[],
    file: FileModel,
    depth: number,
  ): ClassDecl | undefined {
    const own = classes.find(({ outer }) => outer === cls);
    if (own || depth > 6) return own;
    for (const { name } of cls.supertypes) {
      const parent = name.includes('.')
        ? this.ownByFullName(name)
        : this.nearest(name, cls.outer, file, depth + 1);
      const found =
        parent &&
        this.nestedIn(
          parent,
          classes,
          this.homes.get(parent) ?? file,
          depth + 1,
        );
      if (found) return found;
    }
    return undefined;
  }

  private ownByFullName(name: string): ClassDecl | undefined {
    const classes = this.called(simpleName(name));
    return (
      classes.find((cls) => cls.name === name || cls.qualified === name) ??
      classes.find((cls) => cls.name.endsWith('.' + name))
    );
  }

  /**
   * A type written in a class, as it is meant there: of two classes called Node the one seen from
   * that class, by its full name. A name only one class has stays as it is written.
   */
  meant(type: JType, info: ClassInfo): JType {
    const own = this.ownClasses();
    this.shared ??= new Set(
      own
        .filter(
          (cls) =>
            this.called(simpleName(cls.name)).length > 1 ||
            (cls.outer && jdkClass(simpleName(cls.name))),
        )
        .map(({ name }) => simpleName(name)),
    );
    const file = this.homes.get(info);
    if (!this.shared.size || !file) return type;
    const names = this.shared;
    const visit = (at: JType): JType => {
      if (at.wildcard) return at.bound ? { ...at, bound: visit(at.bound) } : at;
      const args = at.args.length ? at.args.map(visit) : at.args;
      if (!names.has(at.name)) return { ...at, args };
      for (
        let cls: ClassDecl | undefined = info as ClassDecl;
        cls;
        cls = cls.outer
      )
        if (cls.typeParams.some(({ name }) => name === at.name))
          return { ...at, args };
      const seen = this.nearest(at.name, info as ClassDecl, file);
      const name = seen?.qualified ?? jdkClass(at.name)?.qualified;
      return name && !(seen && this.twinNames().has(seen.name))
        ? { ...at, name, args }
        : { ...at, args };
    };
    return visit(type);
  }

  /** The parameters of a class's constructors, their types as meant in that class. */
  constructors(info: ClassInfo): ClassInfo['constructors'] {
    return info.constructors.map((params) =>
      params.map((param) => ({ ...param, type: this.meant(param.type, info) })),
    );
  }

  /**
   * A type name means the same at every offset inside one class (ownClass looks only at the
   * classes around the offset), so what is worked out about a type there is kept by that class:
   * the innermost one around the offset. Only classes of one name in two methods (twinAt) make it
   * differ from method to method.
   */
  private place(cls: ClassDecl | undefined, offset: number): Place {
    const key =
      (cls && this.twinNames().size && methodAround(cls, offset)) || cls;
    let place = this.places.get(key);
    if (!place) {
      place = { ancestors: new Map(), members: new Map() };
      this.places.set(key, place);
    }
    return place;
  }

  /** The class a type name refers to at offset ("Entry", "Map.Entry", "java.util.List"). */
  resolve(name: string, offset = 0): ClassInfo | undefined {
    if (!name || name === '?') return undefined;
    const own = this.ownClass(name, offset);
    if (own) return own;
    const info = jdkClass(name);
    // import java.sql.Date: a Date is that one, which the editor does not know.
    if (info && !name.includes('.')) {
      const imported = this.importOf(name, this.model);
      if (imported && imported !== info.qualified) return jdkClass(imported);
    }
    if (info) return info;
    // Outer.Inner where Outer is the file's class and Inner a JDK type is not a thing;
    // a qualified JDK name (java.util.Map.Entry) is covered by jdkClass.
    return undefined;
  }

  ownClass(name: string, offset: number): ClassDecl | undefined {
    // An anonymous class has no name to be called by: it is known only inside its own body.
    if (name.includes('new ')) {
      let cls = classAt(this.model, offset);
      while (cls && cls.name !== name) cls = cls.outer;
      return cls;
    }
    if (name.includes('.')) {
      const full = this.ownByFullName(name);
      return full && this.twinAt(full, offset);
    }
    const classes = this.called(name);
    if (!classes.length) return undefined;
    const near = this.seen(name, offset);
    if (near) return near;
    // Seen from nowhere here: a class of the JDK called so is meant, or else any that there is.
    return jdkClass(name) ||
      /^javax?\./.test(this.importOf(name, this.model) ?? '')
      ? undefined
      : classes[0];
  }

  private twinNames() {
    return (this.twins ??= new Set(
      this.model.classes
        .map(({ name }) => name)
        .filter((name, index, all) => all.indexOf(name) !== index),
    ));
  }

  /** Two methods may each have a class of one name: the one of the method around the offset. */
  private twinAt(cls: ClassDecl, offset: number): ClassDecl {
    if (!this.twinNames().has(cls.name)) return cls;
    return (
      this.model.classes.find(({ name, outer, nameStart }) => {
        if (name !== cls.name) return false;
        const method = outer && methodAround(outer, nameStart);
        return method && method === methodAround(outer, offset);
      }) ?? cls
    );
  }

  /** The bound of a type variable visible at offset (T extends Comparable<T> → Comparable<T>). */
  typeVariable(name: string, offset: number): JType | undefined {
    for (let cls = classAt(this.model, offset); cls; cls = cls.outer) {
      const method = cls.declaredMethods.find(
        ({ bodyStart, bodyEnd }) => bodyStart < offset && offset <= bodyEnd,
      );
      const param =
        method?.typeParams.find((candidate) => candidate.name === name) ??
        cls.typeParams.find((candidate) => candidate.name === name);
      if (param) return param.bound ?? objectType;
    }
    return undefined;
  }

  /**
   * The supertypes of a type in lookup order, each with its own type arguments
   * (ArrayList<String> → List<String>, SequencedCollection<String>, Collection<String>…).
   */
  ancestors(type: JType, offset = 0): Ancestor[] {
    // Completion asks this for hundreds of classes at one offset, the checks at every token.
    const known = this.place(classAt(this.model, offset), offset).ancestors;
    const key = JSON.stringify(type);
    const cached = known.get(key);
    if (cached) return cached;
    const computed = this.computeAncestors(type, offset);
    known.set(key, computed);
    return computed;
  }

  private computeAncestors(type: JType, offset = 0): Ancestor[] {
    const result: Ancestor[] = [];
    const seen = new Set<string>();
    const visit = (current: JType, ofJdk = false) => {
      // The parents of a JDK class are of the JDK, whatever the person's own classes are called.
      const info =
        (ofJdk ? jdkClass(current.name) : undefined) ??
        this.resolve(current.name, offset);
      if (!info || seen.has(info.name)) return;
      seen.add(info.name);
      result.push({ info, type: current });
      const bindings = bindingsFor(info, current);
      const isJdk = jdkClass(info.qualified) === info;
      for (const parent of info.supertypes)
        visit(substitute(this.meant(parent, info), bindings), isJdk);
    };
    visit(type);
    if (!seen.has('Object')) {
      const object = this.resolve('Object');
      if (object) result.push({ info: object, type: objectType });
    }
    return result;
  }

  /** The type viewed as a supertype by name: List<String> as Iterable → Iterable<String>. */
  asSuper(type: JType, name: string, offset = 0): JType | undefined {
    const target = simpleName(name);
    return this.ancestors(type, offset).find(
      ({ info }) => simpleName(info.name) === target,
    )?.type;
  }

  /**
   * Fields and methods available on a type, most specific first, with the class's type
   * arguments substituted. Arrays have length and clone; type variables use their bound.
   * Worked out once per place and shared: the lists and what is in them are not to be changed.
   */
  members(type: JType, offset = 0): Members {
    const innermost = classAt(this.model, offset);
    // Beside the classes around the offset only their generic methods matter (typeVariable).
    let generic = '';
    for (let cls = innermost; cls; cls = cls.outer) {
      const index = cls.declaredMethods.findIndex(
        ({ bodyStart, bodyEnd }) => bodyStart < offset && offset <= bodyEnd,
      );
      generic +=
        index >= 0 && cls.declaredMethods[index]!.typeParams.length
          ? `${index},`
          : ',';
    }
    const places = this.place(innermost, offset).members;
    let known = places.get(generic);
    if (!known) {
      known = new Map();
      places.set(generic, known);
    }
    const key = JSON.stringify(type);
    let found = known.get(key);
    if (!found) {
      found = this.computeMembers(type, offset);
      known.set(key, found);
    }
    return found;
  }

  private computeMembers(type: JType, offset: number): Members {
    const methods: ResolvedMethod[] = [];
    const fields: ResolvedField[] = [];
    let target = type;
    if (target.dims === 0 && !this.resolve(target.name, offset)) {
      const bound = this.typeVariable(target.name, offset);
      if (bound) target = bound;
    }
    if (target.dims > 0) {
      const array: ClassInfo = {
        name: 'array',
        qualified: 'array',
        pkg: '',
        kind: 'class',
        isAbstract: false,
        isFinal: true,
        typeParams: [],
        supertypes: [],
        methods: [],
        fields: [],
        constructors: [],
      };
      fields.push({
        name: 'length',
        type: simpleType('int'),
        isStatic: false,
        isFinal: true,
        owner: 'array',
        declaring: array,
      });
      methods.push({
        name: 'clone',
        params: [],
        returnType: target,
        typeParams: [],
        isStatic: false,
        isAbstract: false,
        owner: 'array',
        declaring: array,
      });
      target = objectType;
    }
    if (isPrimitive(target)) return { methods: [], fields: [] };
    const signatures = new Set(methods.map(signature));
    const fieldNames = new Set(fields.map(({ name }) => name));
    for (const { info, type: viewed } of this.ancestors(target, offset)) {
      const bindings = bindingsFor(info, viewed);
      for (const method of info.methods) {
        const resolved: ResolvedMethod = {
          ...method,
          params: method.params.map((param) => ({
            ...param,
            type: substitute(this.meant(param.type, info), bindings),
          })),
          returnType: substitute(this.meant(method.returnType, info), bindings),
          declaring: info,
          origin: method,
        };
        const key = signature(resolved);
        if (signatures.has(key)) continue;
        signatures.add(key);
        methods.push(resolved);
      }
      for (const field of info.fields) {
        if (fieldNames.has(field.name)) continue;
        fieldNames.add(field.name);
        fields.push({
          ...field,
          type: substitute(this.meant(field.type, info), bindings),
          declaring: info,
        });
      }
    }
    return { methods, fields };
  }

  /** Nested classes of a class (Map → Entry), for Type.Nested. */
  nestedClasses(info: ClassInfo): ClassInfo[] {
    const own = this.ownClasses().filter(
      (cls) => cls.outer?.name === info.name,
    );
    const jdk = info.qualified.startsWith('java.')
      ? ['Map.Entry']
          .filter((name) => name.startsWith(info.name + '.'))
          .map((name) => jdkClass(name)!)
          .filter(Boolean)
      : [];
    return [...own, ...jdk];
  }

  /** The single abstract method of a functional interface, viewed through the type. */
  functionalMethod(type: JType, offset = 0): ResolvedMethod | undefined {
    const info = this.resolve(type.name, offset);
    if (!info || info.kind !== 'interface') return undefined;
    for (const { info: ancestor, type: viewed } of this.ancestors(
      type,
      offset,
    )) {
      if (ancestor.kind !== 'interface') continue;
      // The single abstract method; equals/hashCode/toString redeclared from Object don't count.
      const method = ancestor.methods.find(
        (candidate) =>
          !candidate.isStatic &&
          candidate.isAbstract &&
          !(
            (candidate.name === 'equals' && candidate.params.length === 1) ||
            (candidate.name === 'hashCode' && !candidate.params.length) ||
            (candidate.name === 'toString' && !candidate.params.length)
          ),
      );
      if (method) {
        const bindings = bindingsFor(ancestor, viewed);
        return {
          ...method,
          params: method.params.map((param) => ({
            ...param,
            type: substitute(this.meant(param.type, ancestor), bindings),
          })),
          returnType: substitute(
            this.meant(method.returnType, ancestor),
            bindings,
          ),
          declaring: ancestor,
        };
      }
    }
    return undefined;
  }
}

export function signature(method: MethodInfo) {
  return `${method.name}(${method.params.map(({ type }) => type.name + '[]'.repeat(type.dims)).join(',')})`;
}

/** Element type when iterating: arrays and Iterable<T>. */
export function iteratedType(
  universe: Universe,
  type: JType,
  offset = 0,
): JType | undefined {
  if (type.dims > 0) return elementType(type);
  const iterable = universe.asSuper(type, 'Iterable', offset);
  const arg = iterable?.args[0];
  return arg ? capture(arg) : undefined;
}

export type InferContext = {
  model: FileModel;
  universe: Universe;
  /** Where the expression is, for locals and enclosing classes. */
  offset: number;
  /** Types of lambda parameters while inferring a lambda body. */
  bound?: Map<string, JType | undefined>;
  /** What the call closed by this token is passed to: a parameter of the call around it. */
  expected?: { close: number; type: JType };
  depth?: number;
};

const literalTypes: Record<string, string> = {
  true: 'boolean',
  false: 'boolean',
};

function literalType(token: Token): JType | undefined {
  if (token.kind === 'string') return simpleType('String');
  if (token.kind === 'char') return simpleType('char');
  if (token.kind === 'number') {
    const text = token.text.toLowerCase();
    // 0x1.8p1 is a double (or a float: 0x1p3f).
    if (/^0x.*p/.test(text))
      return simpleType(text.endsWith('f') ? 'float' : 'double');
    if (/^0x/.test(text))
      return simpleType(text.endsWith('l') ? 'long' : 'int');
    if (text.endsWith('l')) return simpleType('long');
    if (text.endsWith('f')) return simpleType('float');
    if (text.endsWith('d') || text.includes('.') || text.includes('e'))
      return simpleType('double');
    return simpleType('int');
  }
  const named = literalTypes[token.text];
  return named ? simpleType(named) : undefined;
}

/** Index of the "(" / "[" / "<" matching the closer at index, scanning back. */
export function openerOf(tokens: Token[], index: number): number {
  const close = tokens[index]!.text;
  const open =
    close === ')' ? '(' : close === ']' ? '[' : close === '}' ? '{' : '<';
  let depth = 0;
  for (let i = index; i >= 0; i--) {
    const text = tokens[i]!.text;
    if (text === close) depth++;
    else if (text === open && --depth === 0) return i;
  }
  return 0;
}

/**
 * Where the primary chain ending just before end starts: a.b(c).d[e] ends at end-1.
 * Handles calls, array access, generics in "new", casts and parentheses.
 */
export function chainStart(tokens: Token[], end: number): number {
  let i = end - 1;
  for (;;) {
    const token = tokens[i];
    if (!token) return i + 1;
    let atom = i;
    if (token.text === ')') {
      const open = openerOf(tokens, i);
      let callee = open - 1;
      if (tokens[callee]?.text === '>') callee = openerOf(tokens, callee) - 1;
      if (
        tokens[callee]?.kind === 'ident' ||
        tokens[callee]?.text === 'this' ||
        tokens[callee]?.text === 'super'
      ) {
        atom = callee;
      } else {
        atom = open;
      }
    } else if (token.text === ']') {
      i = openerOf(tokens, i) - 1;
      continue;
    } else if (
      token.kind !== 'ident' &&
      token.kind !== 'string' &&
      token.kind !== 'char' &&
      token.kind !== 'number' &&
      !['this', 'super', 'true', 'false', 'null', 'class'].includes(token.text)
    ) {
      return i + 1;
    }
    if (tokens[atom - 1]?.text === 'new') return atom - 1;
    // new java.util.ArrayList<>() — the qualified name before the call.
    if (tokens[atom - 1]?.text === '.') {
      i = atom - 2;
      continue;
    }
    return atom;
  }
}

export function splitArguments(
  tokens: Token[],
  open: number,
  close: number,
): [number, number][] {
  const args: [number, number][] = [];
  if (close - open <= 1) return args;
  let start = open + 1;
  let depth = 0;
  for (let i = open + 1; i < close; i++) {
    const text = tokens[i]!.text;
    const generic = text === '<' ? expressionTypeArgsEnd(tokens, i) : undefined;
    if (generic) i = generic - 1;
    else if (text === '(' || text === '[' || text === '{') depth++;
    else if (text === ')' || text === ']' || text === '}') depth--;
    else if (text === ',' && depth === 0) {
      args.push([start, i]);
      start = i + 1;
    }
  }
  args.push([start, close]);
  return args;
}

/** Index of the "::" of a method reference argument, or -1. */
function methodRefAt(tokens: Token[], [from, to]: [number, number]) {
  let depth = 0;
  for (let i = from; i < to; i++) {
    const text = tokens[i]!.text;
    if (text === '(' || text === '[' || text === '{') depth++;
    else if (text === ')' || text === ']' || text === '}') depth--;
    else if (text === '::' && depth === 0) return i;
  }
  return -1;
}

/** Lambdas and method references: their type comes from the parameter they are passed to. */
function isFunctionalArg(tokens: Token[], arg: [number, number]) {
  return isLambda(tokens, arg) || methodRefAt(tokens, arg) >= 0;
}

function isLambda(tokens: Token[], [from, to]: [number, number]) {
  let depth = 0;
  for (let i = from; i < to; i++) {
    const text = tokens[i]!.text;
    if (text === '(' || text === '[' || text === '{') depth++;
    else if (text === ')' || text === ']' || text === '}') depth--;
    else if (text === '->' && depth === 0) return true;
  }
  return false;
}

/** Binds method type variables by matching a parameter type against an argument type. */
function unify(
  universe: Universe,
  param: JType,
  arg: JType,
  vars: Set<string>,
  bindings: Map<string, JType>,
  offset: number,
  widen = false,
) {
  if (param.wildcard) {
    if (param.bound)
      unify(universe, param.bound, arg, vars, bindings, offset, widen);
    return;
  }
  if (vars.has(param.name) && param.args.length === 0) {
    if (arg.dims < param.dims) return;
    // Arrays.asList(new int[2]) is a List<int[]>: an int is no T.
    if (
      param.dims > 0 &&
      arg.dims === param.dims &&
      isPrimitive({ ...arg, dims: 0 })
    ) {
      if (!bindings.has(param.name)) bindings.set(param.name, arg);
      return;
    }
    const bound = {
      ...boxed({ ...arg, dims: arg.dims - param.dims }),
      dims: arg.dims - param.dims,
    };
    if (bound.name === '?' || bound.name === 'null' || bound.unsure) return;
    const before = bindings.get(param.name);
    // List.of(new Circle(1), new Square(2)) is a list of what both of them are.
    if (!before) bindings.set(param.name, bound);
    else if (widen)
      bindings.set(param.name, commonType(universe, before, bound, offset));
    return;
  }
  if (!param.args.length) return;
  if (arg.wildcard) {
    if (arg.bound) unify(universe, param, arg.bound, vars, bindings, offset);
    return;
  }
  const viewed =
    arg.name === param.name ? arg : universe.asSuper(arg, param.name, offset);
  if (!viewed) return;
  param.args.forEach((paramArg, index) => {
    const argArg = viewed.args[index];
    // For inference, ? super T and ? extends T both stand for T.
    if (argArg)
      unify(
        universe,
        paramArg,
        argArg.wildcard && argArg.bound ? argArg.bound : capture(argArg),
        vars,
        bindings,
        offset,
      );
  });
}

function rank(
  universe: Universe,
  param: JType,
  arg: JType | undefined,
  offset: number,
): number {
  if (!arg) return 0;
  // An int[] is one T, and no T[]; a String[] is both, and better a T[].
  const variable = param.name.length === 1 || param.name === 'Object';
  if (variable && param.dims < arg.dims) return 0.5;
  if (
    variable &&
    param.dims === arg.dims &&
    param.dims > 0 &&
    isPrimitive({ ...arg, dims: 0 })
  )
    return -2;
  if (param.dims !== arg.dims)
    return param.dims > 0 && arg.dims === 0 ? -1 : -2;
  if (isPrimitive(param) !== isPrimitive(arg)) {
    return simpleName(boxed(param).name) === simpleName(boxed(arg).name)
      ? 1
      : -1;
  }
  if (simpleName(param.name) === simpleName(arg.name)) return 3;
  if (isPrimitive(param)) {
    const widening = [
      'byte',
      'short',
      'char',
      'int',
      'long',
      'float',
      'double',
    ];
    return widening.indexOf(arg.name) <= widening.indexOf(param.name) ? 1 : -1;
  }
  if (param.name.length === 1 || param.name === 'Object') return 1;
  return universe.asSuper(arg, param.name, offset) ? 2 : 0;
}

const widerThan: Record<string, string[]> = {
  byte: ['short', 'int', 'long', 'float', 'double'],
  short: ['int', 'long', 'float', 'double'],
  char: ['int', 'long', 'float', 'double'],
  int: ['long', 'float', 'double'],
  long: ['float', 'double'],
  float: ['double'],
};
const widens = (from: string, to: string) =>
  from === to || !!widerThan[from]?.includes(to);

/**
 * How Java would pass this argument (JLS 15.12.2): 1 as it is, 2 boxed or unboxed, Infinity not at
 * all. What is not known fits as it is.
 */
function passing(
  universe: Universe,
  param: JType,
  arg: JType | undefined,
  offset: number,
): number {
  if (!arg || arg.unsure || arg.name === '?' || arg.name === 'void') return 1;
  const variable = param.name.length === 1 || param.name === 'Object';
  if (arg.dims > 0) {
    if (variable && param.dims < arg.dims) return 1;
    if (param.dims !== arg.dims)
      return ['Cloneable', 'Serializable'].includes(simpleName(param.name)) &&
        !param.dims
        ? 1
        : Infinity;
    const [to, from] = [elementType(param), elementType(arg)];
    if (isPrimitive({ ...to, dims: 0 }) || isPrimitive({ ...from, dims: 0 }))
      return to.name === from.name ? 1 : Infinity;
    return passing(universe, { ...to, dims: 0 }, { ...from, dims: 0 }, offset);
  }
  if (param.dims > 0) return Infinity;
  if (isPrimitive(arg)) {
    if (isPrimitive(param)) return widens(arg.name, param.name) ? 1 : Infinity;
    return variable || universe.asSuper(boxed(arg), param.name, offset)
      ? 2
      : Infinity;
  }
  if (isPrimitive(param)) {
    const own = unboxed(arg);
    if (own) return widens(own.name, param.name) ? 2 : Infinity;
    // A variable of a type may stand for a box.
    return universe.resolve(arg.name, offset) ? Infinity : 2;
  }
  return variable ||
    simpleName(param.name) === simpleName(arg.name) ||
    universe.asSuper(arg, param.name, offset) ||
    !universe.resolve(arg.name, offset) ||
    !universe.resolve(param.name, offset)
    ? 1
    : Infinity;
}

class Inference {
  constructor(
    readonly ctx: InferContext,
    readonly tokens: Token[],
  ) {}

  get universe() {
    return this.ctx.universe;
  }

  /** The type of the expression in tokens from..to (exclusive). */
  range(from: number, to: number): Inferred | undefined {
    if ((this.ctx.depth ?? 0) > 12 || from >= to) return undefined;
    const primary = this.primary(from, to);
    if (!primary) return undefined;
    let [current, i] = primary;
    while (i < to && current) {
      const text = this.tokens[i]!.text;
      if (text === '.') {
        const member = this.tokens[i + 1];
        if (!member) return current;
        if (member.text === 'class') {
          current = {
            kind: 'value',
            type: simpleType('Class', [current.type]),
          };
          i += 2;
          continue;
        }
        // Map.Entry.<String, Integer>comparingByValue(): the types are said, not worked out.
        if (member.text === '<') {
          const said = readTypeArguments(this.tokens, i + 1);
          const called = said && this.tokens[said.next];
          if (!called || this.tokens[said.next + 1]?.text !== '(')
            return undefined;
          const close = openerClose(this.tokens, said.next + 1);
          current = this.call(
            current,
            called.text,
            said.next + 1,
            close,
            said.args,
          );
          i = close + 1;
          continue;
        }
        if (this.tokens[i + 2]?.text === '(') {
          const close = openerClose(this.tokens, i + 2);
          current = this.call(current, member.text, i + 2, close);
          i = close + 1;
        } else {
          current = this.field(current, member.text);
          i += 2;
        }
        continue;
      }
      if (text === '[') {
        const close = openerClose(this.tokens, i);
        current =
          current.kind === 'value' && current.type.dims > 0
            ? { kind: 'value', type: elementType(current.type) }
            : undefined;
        i = close + 1;
        continue;
      }
      return current;
    }
    return current;
  }

  primary(
    from: number,
    to: number,
  ): [Inferred | undefined, number] | undefined {
    const t = this.tokens;
    const token = t[from]!;
    const literal = literalType(token);
    if (literal) return [{ kind: 'value', type: literal }, from + 1];
    if (token.text === 'null') return [undefined, from + 1];
    if (token.text === 'this' || token.text === 'super') {
      const cls = classAt(this.ctx.model, this.ctx.offset);
      if (!cls) return [undefined, from + 1];
      if (token.text === 'super' && t[from + 1]?.text !== '(') {
        const parent =
          cls.supertypes.find(
            (type) => this.universe.resolve(type.name)?.kind !== 'interface',
          ) ?? objectType;
        return [{ kind: 'value', type: parent }, from + 1];
      }
      if (t[from + 1]?.text === '(')
        return [undefined, openerClose(t, from + 1) + 1];
      return [
        {
          kind: 'value',
          type: simpleType(
            cls.name,
            cls.typeParams.map(({ name }) => simpleType(name)),
          ),
        },
        from + 1,
      ];
    }
    if (token.text === 'new') {
      const type = readType(t, from + 1);
      if (!type) return undefined;
      let next = type.next;
      if (t[next]?.text === '[') {
        let dims = 0;
        while (t[next]?.text === '[') {
          next = openerClose(t, next) + 1;
          dims++;
        }
        if (t[next]?.text === '{') next = openerClose(t, next) + 1;
        return [
          {
            kind: 'value',
            type: { ...type.type, dims: type.type.dims + dims },
          },
          next,
        ];
      }
      if (t[next]?.text === '(') next = openerClose(t, next) + 1;
      if (t[next]?.text === '{') {
        next = openerClose(t, next) + 1;
        // new Object() { void hi() {} }.hi(): what it adds of its own is not known out here.
        if (t[next]?.text === '.') return [undefined, next];
      }
      return [{ kind: 'value', type: type.type }, next];
    }
    if (token.text === '(') {
      const close = openerClose(t, from);
      // A cast: (Type) operand.
      const cast = readType(t, from + 1);
      if (
        cast &&
        cast.next === close &&
        close + 1 < to &&
        this.isCastOperand(close + 1)
      ) {
        const operandEnd = this.castOperandEnd(close + 1, to);
        return [{ kind: 'value', type: cast.type }, operandEnd];
      }
      const inner = this.expression(from + 1, close);
      return [inner && { kind: 'value', type: inner }, close + 1];
    }
    if (token.kind === 'ident') {
      if (t[from + 1]?.text === '(') {
        const close = openerClose(t, from + 1);
        return [this.call(undefined, token.text, from + 1, close), close + 1];
      }
      const variable = this.variable(token.text);
      if (variable) return [{ kind: 'value', type: variable }, from + 1];
      // A type name, possibly qualified (java.util.List, Map.Entry).
      let name = token.text;
      let i = from + 1;
      for (;;) {
        const info = this.universe.resolve(name, this.ctx.offset);
        if (
          info &&
          !(
            t[i]?.text === '.' &&
            t[i + 1]?.kind === 'ident' &&
            this.universe.resolve(`${name}.${t[i + 1]!.text}`)
          )
        ) {
          return [{ kind: 'type', info, type: simpleType(info.name) }, i];
        }
        if (t[i]?.text === '.' && t[i + 1]?.kind === 'ident') {
          name += '.' + t[i + 1]!.text;
          i += 2;
          continue;
        }
        return [undefined, i];
      }
    }
    return undefined;
  }

  isCastOperand(index: number) {
    const token = this.tokens[index]!;
    return (
      token.kind === 'ident' ||
      token.kind === 'string' ||
      token.kind === 'number' ||
      token.kind === 'char' ||
      ['(', 'this', 'new', 'super', '!', '~'].includes(token.text)
    );
  }

  castOperandEnd(index: number, to: number) {
    // The operand of a cast is a unary expression: a primary chain.
    let i = index;
    while (i < to) {
      const text = this.tokens[i]!.text;
      if (text === '(' || text === '[') {
        i = openerClose(this.tokens, i) + 1;
        continue;
      }
      if (text === '.' || this.tokens[i]!.kind === 'ident' || text === 'new') {
        i++;
        continue;
      }
      if (i === index) {
        i++;
        continue;
      }
      break;
    }
    return i;
  }

  variable(name: string): JType | undefined {
    if (this.ctx.bound?.has(name)) return this.ctx.bound.get(name);
    const local = localsAt(this.ctx.model, this.ctx.offset).find(
      (candidate) => candidate.name === name,
    );
    if (local) return localType(this.ctx, local);
    for (
      let cls = classAt(this.ctx.model, this.ctx.offset);
      cls;
      cls = cls.outer
    ) {
      const field = this.universe
        .members(
          simpleType(
            cls.name,
            cls.typeParams.map(({ name: param }) => simpleType(param)),
          ),
          this.ctx.offset,
        )
        .fields.find((candidate) => candidate.name === name);
      if (field) return field.type;
    }
    return undefined;
  }

  field(owner: Inferred, name: string): Inferred | undefined {
    if (owner.kind === 'type') {
      const nested = this.universe.resolve(
        `${owner.info.name}.${name}`,
        this.ctx.offset,
      );
      if (nested)
        return { kind: 'type', info: nested, type: simpleType(nested.name) };
      const field = this.universe
        .members(owner.type, this.ctx.offset)
        .fields.find(
          (candidate) => candidate.name === name && candidate.isStatic,
        );
      return field ? { kind: 'value', type: field.type } : undefined;
    }
    const field = this.universe
      .members(owner.type, this.ctx.offset)
      .fields.find((candidate) => candidate.name === name);
    return field ? { kind: 'value', type: field.type } : undefined;
  }

  /** Candidate methods for a call: on a receiver, or on the enclosing classes. */
  candidates(owner: Inferred | undefined, name: string): ResolvedMethod[] {
    if (owner) {
      const methods = this.universe
        .members(owner.type, this.ctx.offset)
        .methods.filter((method) => method.name === name);
      return owner.kind === 'type'
        ? methods.filter(({ isStatic }) => isStatic)
        : methods;
    }
    const found: ResolvedMethod[] = [];
    for (
      let cls = classAt(this.ctx.model, this.ctx.offset);
      cls;
      cls = cls.outer
    ) {
      found.push(
        ...this.universe
          .members(
            simpleType(
              cls.name,
              cls.typeParams.map(({ name: param }) => simpleType(param)),
            ),
            this.ctx.offset,
          )
          .methods.filter((method) => method.name === name),
      );
    }
    return found;
  }

  /** Picks the overload for the arguments and returns its (generic-inferred) return type. */
  call(
    owner: Inferred | undefined,
    name: string,
    open: number,
    close: number,
    said?: JType[],
  ): Inferred | undefined {
    const method = this.overload(owner, name, open, close);
    if (!method) return undefined;
    if (said?.length && said.length === method.typeParams.length)
      return {
        kind: 'value',
        type: substitute(
          method.returnType,
          new Map(
            method.typeParams.map((param, index) => [param.name, said[index]!]),
          ),
        ),
      };
    const type = this.returnType(method, open, close);
    return {
      kind: 'value',
      type: this.undecided === method ? { ...type, unsure: true } : type,
    };
  }

  /** The method overload() took although another of a different result fits what is known as well. */
  undecided?: ResolvedMethod;

  overload(
    owner: Inferred | undefined,
    name: string,
    open: number,
    close: number,
  ) {
    this.undecided = undefined;
    const args = splitArguments(this.tokens, open, close);
    const candidates = this.candidates(owner, name).filter(
      ({ params }) =>
        params.length === args.length ||
        (params.at(-1)?.varargs && args.length >= params.length - 1),
    );
    if (candidates.length <= 1) return candidates[0];
    const argTypes = args.map((arg) =>
      isFunctionalArg(this.tokens, arg) ? undefined : this.valueType(arg),
    );
    // Java looks for a method in turns: one that takes the arguments as they are, then one that
    // needs boxing, then one with any number of them. The scores choose within the first found.
    const turns = candidates.map((candidate) =>
      this.turn(candidate, args, argTypes),
    );
    const turn = Math.min(...turns);
    const applicable = candidates.filter(
      (_, index) => turn === Infinity || turns[index] === turn,
    );
    let best = applicable[0]!;
    let bestScore = -Infinity;
    for (const candidate of applicable) {
      let score = candidate.params.length === args.length ? 1 : 0;
      candidate.params.forEach((param, index) => {
        const arg = args[index];
        if (arg && isFunctionalArg(this.tokens, arg)) {
          score += this.universe.functionalMethod(
            capture(param.type),
            this.ctx.offset,
          )
            ? 2
            : -3;
          return;
        }
        score += rank(
          this.universe,
          param.type,
          argTypes[index],
          this.ctx.offset,
        );
      });
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
        this.undecided = undefined;
      } else if (
        score === bestScore &&
        candidate.returnType.name !== best.returnType.name &&
        args.some(
          (arg, index) =>
            !argTypes[index] && !isFunctionalArg(this.tokens, arg),
        )
      )
        this.undecided = best;
    }
    return best;
  }

  /** In which of Java's turns this method can be called so: 1, 2 (boxing), 3 (varargs) or never. */
  turn(
    { params }: ResolvedMethod,
    args: [number, number][],
    argTypes: (JType | undefined)[],
  ): number {
    const fits = (type: JType, index: number) => {
      const [from, to] = args[index]!;
      if (isFunctionalArg(this.tokens, args[index]!))
        return this.universe.functionalMethod(capture(type), this.ctx.offset)
          ? 1
          : Infinity;
      if (to - from === 1 && this.tokens[from]!.text === 'null')
        return isPrimitive(type) ? Infinity : 1;
      return passing(this.universe, type, argTypes[index], this.ctx.offset);
    };
    if (params.length === args.length) {
      const turn = Math.max(1, ...params.map(({ type }, at) => fits(type, at)));
      if (turn < Infinity) return turn;
    }
    if (!params.at(-1)?.varargs) return Infinity;
    const last = params.length - 1;
    return args.every(
      (_, at) =>
        fits(
          at < last ? params[at]!.type : elementType(params[last]!.type),
          at,
        ) < Infinity,
    )
      ? 3
      : Infinity;
  }

  /** `expected`: the parameter the value is passed to, as far as it is known. */
  valueType([from, to]: [number, number], expected?: JType): JType | undefined {
    return this.sub(
      undefined,
      expected && { close: to - 1, type: expected },
    ).expression(from, to);
  }

  /** The type of a whole expression: chains, operators, ternaries, casts and lambdas aside. */
  expression(from: number, to: number): JType | undefined {
    return initializerType(this, [from, to]);
  }

  chainType([from, to]: [number, number]): JType | undefined {
    const inferred = this.sub().range(from, to);
    return inferred?.kind === 'value' ? inferred.type : undefined;
  }

  sub(
    bound?: Map<string, JType | undefined>,
    expected = this.ctx.expected,
    offset = this.ctx.offset,
  ) {
    return new Inference(
      {
        ...this.ctx,
        offset,
        depth: (this.ctx.depth ?? 0) + 1,
        bound: bound ?? this.ctx.bound,
        expected,
      },
      this.tokens,
    );
  }

  returnType(method: ResolvedMethod, open: number, close: number): JType {
    if (!method.typeParams.length) return method.returnType;
    const vars = new Set(method.typeParams.map(({ name }) => name));
    const bindings = new Map<string, JType>();
    const args = splitArguments(this.tokens, open, close);
    // What the call around asks for: in runs.stream().collect(Collectors.toList()) only
    // collect(Collector<? super Run, …>) says that toList() is about Run.
    const asked = new Map<string, JType>();
    if (this.ctx.expected?.close === close)
      unify(
        this.universe,
        method.returnType,
        this.ctx.expected.type,
        vars,
        asked,
        this.ctx.offset,
      );
    const unknown = new Map([...vars].map((name) => [name, unknownType]));
    const settled = args.map((arg) => !isFunctionalArg(this.tokens, arg));
    // What only a lambda's result tells: U in mapping(Function<T, U>, Collector<U, A, R>).
    const told = new Set(
      args.flatMap((_, index) => {
        const type = settled[index] ? undefined : method.params[index]?.type;
        const functional =
          type && this.universe.functionalMethod(type, this.ctx.offset);
        return functional
          ? [...vars].filter(
              (name) =>
                !asked.has(name) &&
                mentions(functional.returnType, name) &&
                !functional.params.some((param) => mentions(param.type, name)),
            )
          : [];
      }),
    );
    // Plain arguments first, then lambdas (their parameter types may need the others), then
    // calls that wait for what a lambda gives.
    const turn = ([, to]: [number, number], index: number) => {
      if (!settled[index]) return 1;
      const type = method.params[index]?.type;
      return type &&
        this.tokens[to - 1]?.text === ')' &&
        [...told].some((name) => mentions(type, name))
        ? 2
        : 0;
    };
    const order = args
      .map((arg, index) => ({
        arg,
        index,
        lambda: !settled[index],
        turn: turn(arg, index),
      }))
      .sort((a, b) => a.turn - b.turn);
    const settle = () => {
      for (const [name, type] of asked)
        if (!bindings.has(name)) bindings.set(name, type);
    };
    for (const { arg, index, lambda } of order) {
      if (lambda) settle();
      const param = method.params[Math.min(index, method.params.length - 1)];
      if (!param) continue;
      const paramType =
        index >= method.params.length - 1 &&
        param.type.dims > 0 &&
        args.length !== method.params.length
          ? elementType(param.type)
          : param.type;
      if (lambda) {
        if (isLambda(this.tokens, arg))
          this.lambdaReturn(paramType, arg, vars, bindings);
        else this.methodRefReturn(paramType, arg, vars, bindings);
        continue;
      }
      const argType = this.valueType(
        arg,
        substitute(paramType, new Map([...unknown, ...asked, ...bindings])),
      );
      if (!argType) continue;
      // T... with one array argument binds T to the element type.
      unify(
        this.universe,
        paramType,
        argType,
        vars,
        bindings,
        this.ctx.offset,
        true,
      );
      if (paramType !== param.type && !bindings.size)
        unify(
          this.universe,
          param.type,
          argType,
          vars,
          bindings,
          this.ctx.offset,
        );
    }
    settle();
    if (args.some((arg) => this.isNewRef(arg)))
      for (const { name, bound } of method.typeParams) {
        const made = bindings.get(name);
        if (made && bound)
          bindings.set(name, this.diamond(made, substitute(bound, bindings)));
      }
    const result = substitute(method.returnType, bindings);
    return erase(result, vars);
  }

  isNewRef(arg: [number, number]) {
    const colons = methodRefAt(this.tokens, arg);
    return colons >= 0 && this.tokens[colons + 1]?.text === 'new';
  }

  /** TreeMap::new where a Map<String, Long> is wanted makes a TreeMap<String, Long>. */
  diamond(made: JType, wanted: JType): JType {
    const info = this.universe.resolve(made.name, this.ctx.offset);
    if (made.args.length || !info?.typeParams.length) return made;
    const names = info.typeParams.map(({ name }) => name);
    const self = simpleType(
      made.name,
      names.map((name) => simpleType(name)),
      made.dims,
    );
    const viewed = this.universe.asSuper(self, wanted.name, this.ctx.offset);
    if (!viewed) return made;
    const vars = new Set(names);
    const args = new Map<string, JType>();
    unify(this.universe, viewed, wanted, vars, args, this.ctx.offset);
    return erase(substitute(self, args), vars);
  }

  /** What a method reference returns: String::length gives R = Integer in map(…). */
  methodRefReturn(
    paramType: JType,
    arg: [number, number],
    vars: Set<string>,
    bindings: Map<string, JType>,
  ) {
    const functional = this.universe.functionalMethod(
      substitute(paramType, bindings),
      this.ctx.offset,
    );
    if (!functional) return;
    const colons = methodRefAt(this.tokens, arg);
    const name = this.tokens[colons + 1]?.text;
    if (!name) return;
    let result: JType | undefined;
    if (name === 'new') {
      result = readType(this.tokens, arg[0])?.type;
    } else {
      const qualifier = this.sub().range(arg[0], colons);
      if (!qualifier) return;
      const methods = this.universe
        .members(qualifier.type, this.ctx.offset)
        .methods.filter((method) => method.name === name);
      const arity = functional.params.length;
      const method =
        qualifier.kind === 'type'
          ? (methods.find(
              (candidate) =>
                candidate.isStatic && candidate.params.length === arity,
            ) ??
            methods.find(
              (candidate) =>
                !candidate.isStatic && candidate.params.length === arity - 1,
            ))
          : methods.find(
              (candidate) =>
                !candidate.isStatic && candidate.params.length === arity,
            );
      result = method?.returnType;
      // A generic method's own variables: Collections::unmodifiableList given a List<Run>.
      if (method?.typeParams.length) {
        const own = new Set(method.typeParams.map((param) => param.name));
        const given = new Map<string, JType>();
        const skipped = arity - method.params.length;
        method.params.forEach((param, index) => {
          const type = functional.params[index + skipped]?.type;
          if (type && !vars.has(type.name))
            unify(
              this.universe,
              param.type,
              capture(type),
              own,
              given,
              this.ctx.offset,
            );
        });
        result = erase(substitute(method.returnType, given), own);
      }
    }
    if (result && !(result.name === 'void' && result.dims === 0)) {
      unify(
        this.universe,
        functional.returnType,
        result,
        vars,
        bindings,
        this.ctx.offset,
      );
    }
  }

  /** Infers what a lambda argument returns, binding R in Function<T, R> and friends. */
  lambdaReturn(
    paramType: JType,
    [from, to]: [number, number],
    vars: Set<string>,
    bindings: Map<string, JType>,
  ) {
    const functional = this.universe.functionalMethod(
      substitute(paramType, bindings),
      this.ctx.offset,
    );
    if (!functional) return;
    const arrow = findArrow(this.tokens, from, to);
    if (arrow < 0) return;
    const names: string[] = [];
    for (let i = from; i < arrow; i++) {
      if (
        this.tokens[i]!.kind === 'ident' &&
        this.tokens[i + 1]?.text !== '<' &&
        !readTypeFollowedByName(this.tokens, i)
      ) {
        names.push(this.tokens[i]!.text);
      }
    }
    const bound = new Map(this.ctx.bound);
    names.forEach((name, index) => {
      const type = functional.params[index]?.type;
      // Not known yet: the name is a parameter all the same, and nothing from outside.
      bound.set(name, type && !vars.has(type.name) ? capture(type) : undefined);
    });
    const values: [number, number][] =
      this.tokens[arrow + 1]?.text === '{'
        ? returnedValues(this.tokens, arrow + 1)
        : [[arrow + 1, to]];
    // return null; says nothing: the first value with a type does.
    for (const [bodyFrom, bodyTo] of values) {
      const body = this.sub(
        bound,
        undefined,
        this.tokens[bodyFrom]?.start,
      ).expression(bodyFrom, bodyTo);
      if (!body || body.unsure) continue;
      unify(
        this.universe,
        functional.returnType,
        body,
        vars,
        bindings,
        this.ctx.offset,
      );
      return;
    }
  }
}

/** The values a lambda's body returns ("{" at open), without those of lambdas and classes in it. */
function returnedValues(tokens: Token[], open: number): [number, number][] {
  const values: [number, number][] = [];
  const close = openerClose(tokens, open);
  for (let i = open + 1; i < close; i++) {
    const text = tokens[i]!.text;
    if (text === '->' && tokens[i + 1]?.text === '{') {
      i = openerClose(tokens, i + 1);
    } else if (text === 'new') {
      const made = readType(tokens, i + 1);
      const args = made && tokens[made.next]?.text === '(' ? made.next : -1;
      const body = args < 0 ? -1 : openerClose(tokens, args) + 1;
      if (tokens[body]?.text === '{') i = openerClose(tokens, body);
    } else if (text === 'return' && tokens[i + 1]?.text !== ';') {
      let end = i + 1;
      while (end < close && tokens[end]!.text !== ';')
        end = ['(', '[', '{'].includes(tokens[end]!.text)
          ? openerClose(tokens, end) + 1
          : end + 1;
      values.push([i + 1, end]);
      i = end;
    }
  }
  return values;
}

function readTypeFollowedByName(tokens: Token[], index: number) {
  const type = readType(tokens, index);
  return !!type &&
    type.next > index &&
    tokens[type.next]?.kind === 'ident' &&
    type.next !== index + 1
    ? false
    : !!type && tokens[type.next]?.kind === 'ident';
}

function findArrow(tokens: Token[], from: number, to: number) {
  for (let i = from; i < to; i++) if (tokens[i]!.text === '->') return i;
  return -1;
}

/** Unbound method type variables become Object, so members still show up. */
function erase(type: JType, vars: Set<string>): JType {
  if (vars.has(type.name) && type.args.length === 0)
    return { ...objectType, dims: type.dims, unsure: true };
  return {
    ...type,
    args: type.args.map((arg) => (arg.wildcard ? arg : erase(arg, vars))),
  };
}

/** Index of the closer matching the opener at index. */
export function openerClose(tokens: Token[], index: number): number {
  const open = tokens[index]!.text;
  const close =
    open === '(' ? ')' : open === '[' ? ']' : open === '{' ? '}' : '>';
  let depth = 0;
  for (let i = index; i < tokens.length; i++) {
    const text = tokens[i]!.text;
    if (text === open) depth++;
    else if (text === close && --depth === 0) return i;
  }
  return tokens.length - 1;
}

/** The type of a local: declared, or inferred from its initializer, loop or lambda. */
export function localType(
  ctx: InferContext,
  local: LocalVar,
): JType | undefined {
  if (local.type) return local.type;
  const depth = (ctx.depth ?? 0) + 1;
  if (depth > 8) return undefined;
  const tokens = ctx.model.tokens;
  const inner = new Inference(
    {
      ...ctx,
      offset: tokens[local.source?.[0] ?? 0]?.start ?? ctx.offset,
      depth,
    },
    tokens,
  );
  if (local.kind === 'foreach' && local.source) {
    const iterated = inner.valueType(local.source);
    return iterated
      ? iteratedType(ctx.universe, iterated, ctx.offset)
      : undefined;
  }
  if ((local.kind === 'local' || local.kind === 'resource') && local.source) {
    // var counter = new Object() { int total; }: a type without a name, with members of its own.
    const from = tokens[local.source[0]];
    if (
      from?.text === 'new' &&
      ctx.model.classes.some(
        (cls) =>
          cls.nameStart === from.start &&
          cls.name.includes('new ') &&
          cls.declaredFields.length + cls.declaredMethods.length > 0,
      )
    )
      return undefined;
    return initializerType(inner, local.source);
  }
  if (local.kind === 'lambda' && local.lambda)
    return lambdaParamType({ ...ctx, depth }, local);
  if (local.part) return partType(ctx, local.part, local.nameStart);
  return undefined;
}

/** The type of one part of a record: x of Point(var x, var y). */
function partType(
  ctx: InferContext,
  { record, index }: NonNullable<LocalVar['part']>,
  offset: number,
): JType | undefined {
  const info = ctx.universe.ownClass(record.name, offset);
  const part = info?.components[index];
  if (!info || !part) return undefined;
  // Pair(var a, var b) says nothing about its own A and B.
  if (
    !record.args.length &&
    info.typeParams.some(({ name }) => mentions(part.type, name))
  )
    return undefined;
  return substitute(part.type, bindingsFor(info, record));
}

/** A var initializer: a chain, or an operator expression (string concatenation, comparison…). */
function initializerType(
  inference: Inference,
  [from, to]: [number, number],
): JType | undefined {
  const tokens = inference.tokens;
  if (from >= to) return undefined;
  if (['-', '+', '~', '++', '--'].includes(tokens[from]!.text))
    return initializerType(inference, [from + 1, to]);
  let depth = 0;
  let question = -1;
  let tested = false;
  const operators: number[] = [];
  for (let i = from; i < to; i++) {
    const text = tokens[i]!.text;
    const generic = text === '<' ? expressionTypeArgsEnd(tokens, i) : undefined;
    if (generic) {
      i = generic - 1;
      continue;
    }
    if (text === '(' || text === '[' || text === '{') depth++;
    else if (text === ')' || text === ']' || text === '}') depth--;
    else if (depth === 0 && text === '?' && question < 0) question = i;
    else if (depth === 0 && text === 'instanceof') tested = true;
    else if (depth === 0 && text === '->') return undefined;
    else if (
      depth === 0 &&
      text === '>' &&
      ['>', '>='].includes(tokens[i + 1]?.text ?? '') &&
      tokens[i + 1]!.start === tokens[i]!.end
    ) {
      // >>, >>> and >>= are shifts, not two comparisons.
      operators.push(-1);
      while (
        tokens[i + 1]?.text === '>' &&
        tokens[i + 1]!.start === tokens[i]!.end
      )
        i++;
      if (tokens[i + 1]?.text === '>=') i++;
    } else if (
      depth === 0 &&
      tokens[i]!.kind === 'op' &&
      /^(\+|-|\*|\/|%|==|!=|<=|>=|<|>|&&|\|\||&|\||\^|<<)$/.test(text) &&
      i > from &&
      // (int) -x: the sign of a number, no subtraction.
      !(
        (text === '-' || text === '+') &&
        tokens[i - 1]!.text === ')' &&
        numeric.includes(tokens[i - 2]!.text) &&
        tokens[i - 3]?.text === '('
      )
    )
      operators.push(i);
  }
  const shifts = operators.includes(-1);
  if (shifts)
    operators.splice(0, operators.length, ...operators.filter((i) => i >= 0));
  if (shifts && !operators.length)
    return inference.chainType([
      from,
      tokens.slice(from, to).findIndex(({ text }) => text === '>') + from,
    ]);
  if (question >= 0) {
    let colon = question + 1;
    let nested = 0;
    let conditionals = 0;
    for (; colon < to; colon++) {
      const text = tokens[colon]!.text;
      if (text === '(' || text === '[' || text === '{') nested++;
      else if (text === ')' || text === ']' || text === '}') nested--;
      else if (text === '?' && nested === 0) conditionals++;
      else if (text === ':' && nested === 0 && conditionals-- === 0) break;
    }
    const first = initializerType(inference, [question + 1, colon]);
    const second = initializerType(inference, [colon + 1, to]);
    return first && second
      ? commonType(inference.universe, first, second, inference.ctx.offset)
      : (first ?? second);
  }
  if (tested) return simpleType('boolean');
  if (tokens[from]?.text === '!') return simpleType('boolean');
  if (!operators.length) return inference.chainType([from, to]);
  if (
    operators.some((i) =>
      ['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(tokens[i]!.text),
    )
  ) {
    return simpleType('boolean');
  }
  const parts: [number, number][] = [];
  let start = from;
  for (const op of operators) {
    parts.push([start, op]);
    start = op + 1;
  }
  parts.push([start, to]);
  const types = parts.map((part) => inference.chainType(part));
  if (
    operators.some((i) => tokens[i]!.text === '+') &&
    types.some((type) => type?.name === 'String' && type.dims === 0)
  ) {
    return simpleType('String');
  }
  const widest = types.reduce<string | undefined>((best, type) => {
    const name =
      type && numeric.includes(unbox(type.name)) ? unbox(type.name) : undefined;
    if (!name) return best;
    if (!best)
      return name === 'byte' || name === 'short' || name === 'char'
        ? 'int'
        : name;
    return numeric.indexOf(name) > numeric.indexOf(best) ? name : best;
  }, undefined);
  // With a part that is not known ("a" + unknown() + 1) the whole is a guess.
  if (types.some((type) => !type || type.unsure)) {
    const guess = widest ? simpleType(widest) : types.find(Boolean);
    return guess && { ...guess, unsure: true };
  }
  return widest ? simpleType(widest) : types[0];
}

const numeric = ['byte', 'short', 'char', 'int', 'long', 'float', 'double'];

/** What two values of different types are together: c ? 1 : 2.5 is a double, a Circle or a Square a Shape. */
function commonType(
  universe: Universe,
  a: JType,
  b: JType,
  offset: number,
): JType {
  if (JSON.stringify(a) === JSON.stringify(b) || b.unsure) return a;
  if (a.unsure) return b;
  if (a.dims || b.dims) return a.dims === b.dims && a.name === b.name ? a : b;
  const [x, y] = [unbox(a.name), unbox(b.name)];
  if (numeric.includes(x) && numeric.includes(y))
    return simpleType(numeric.indexOf(x) > numeric.indexOf(y) ? x : y);
  if (x === y) return simpleType(x);
  const [left, right] = [boxed(a), boxed(b)];
  const shared = universe
    .ancestors(left, offset)
    .filter(
      ({ info }) =>
        info.name !== 'Object' && universe.asSuper(right, info.name, offset),
    );
  // Of what both are (two records are a Shape and a Record) the file's own type says the most.
  const own = universe.ownClasses() as ClassInfo[];
  const best = shared.find(({ info }) => own.includes(info)) ?? shared[0];
  if (!best) return { ...objectType, unsure: true };
  return shared.every(({ info }) =>
    universe.asSuper(best.type, info.name, offset),
  )
    ? best.type
    : { ...best.type, unsure: true };
}

function unbox(name: string) {
  const map: Record<string, string> = {
    Integer: 'int',
    Long: 'long',
    Double: 'double',
    Float: 'float',
    Short: 'short',
    Byte: 'byte',
    Character: 'char',
  };
  return map[name] ?? name;
}

/** An untyped lambda parameter: from the functional interface the called method expects. */
function lambdaParamType(
  ctx: InferContext,
  local: LocalVar,
): JType | undefined {
  const { open, argIndex, paramIndex, start } = local.lambda!;
  const paramType =
    start === undefined
      ? expectedArgumentType(ctx, open, argIndex, 0, true)
      : lambdaTarget(ctx, start);
  if (!paramType) return undefined;
  const functional = ctx.universe.functionalMethod(
    capture(paramType),
    ctx.offset,
  );
  const type = functional?.params[paramIndex]?.type;
  return type ? capture(type) : undefined;
}

/**
 * What the lambda beginning at start is for, when it is no argument itself: the variable it is
 * given to, the method's result, the cast before it; also as a branch of "? :" or of a switch, and
 * as the result of another lambda (a -> b -> a + b).
 */
export function lambdaTarget(
  ctx: InferContext,
  start: number,
  depth = 0,
): JType | undefined {
  const tokens = ctx.model.tokens;
  if (depth > 5 || start <= 0) return undefined;
  const before = tokens[start - 1]!.text;
  if (before === '=') return targetType(ctx, start, start, 0);
  if (before === '(' || before === ',') {
    // An argument: the call's "(" and the arguments before this one.
    let index = 0;
    let level = 0;
    for (let j = start - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === ')' || text === ']' || text === '}') level++;
      else if (text === '(' || text === '[' || text === '{') {
        if (level-- > 0) continue;
        return text === '(' &&
          (tokens[j - 1]?.kind === 'ident' || tokens[j - 1]?.text === '>')
          ? expectedArgumentType(ctx, j, index, depth, true)
          : undefined;
      } else if (text === ',' && level === 0) index++;
      else if (text === ';' && level === 0) return undefined;
    }
    return undefined;
  }
  if (before === ')') {
    const open = openerOf(tokens, start - 1);
    const cast = readType(tokens, open + 1);
    return cast?.next === start - 1 ? cast.type : undefined;
  }
  /** The start of the expression that ends right before index. */
  const from = (index: number) => {
    let level = 0;
    for (let j = index - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === ')' || text === ']' || text === '}') level++;
      else if (text === '(' || text === '[' || text === '{') {
        if (level-- === 0) return j + 1;
      } else if (
        level === 0 &&
        ['=', ',', ';', 'return', 'yield', '->'].includes(text)
      )
        return j + 1;
    }
    return 0;
  };
  if (before === '?' || before === ':')
    return lambdaTarget(ctx, from(start - 1), depth + 1);
  /** The "{" around index, and what stands before it. */
  const around = (index: number) => {
    let level = 0;
    for (let j = index - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === ')' || text === ']' || text === '}') level++;
      else if (text === '(' || text === '[' || text === '{')
        if (level-- === 0) return j;
    }
    return -1;
  };
  const isCase = (arrow: number) => {
    const first = from(arrow);
    let j = arrow - 1;
    while (
      j >= 0 &&
      !['case', 'default', ';', '{', '}'].includes(tokens[j]!.text)
    )
      j--;
    return ['case', 'default'].includes(tokens[j]?.text ?? '') && j <= first;
  };
  /** The switch whose branch index stands in. */
  const ofSwitch = (index: number) => {
    const brace = around(index);
    if (tokens[brace]?.text !== '{' || tokens[brace - 1]?.text !== ')')
      return undefined;
    const head = openerOf(tokens, brace - 1) - 1;
    return tokens[head]?.text === 'switch'
      ? lambdaTarget(ctx, head, depth + 1)
      : undefined;
  };
  /** What the lambda with its arrow at index gives back. */
  const ofLambda = (arrow: number) => {
    const first =
      tokens[arrow - 1]?.text === ')' ? openerOf(tokens, arrow - 1) : arrow - 1;
    const outer = lambdaTarget(ctx, first, depth + 1);
    return (outer && ctx.universe.functionalMethod(capture(outer), ctx.offset))
      ?.returnType;
  };
  if (before === '->')
    return isCase(start - 1) ? ofSwitch(start - 1) : ofLambda(start - 1);
  if (before === 'yield') return ofSwitch(around(start) - 1);
  if (before === 'return') {
    // Out of the method, or of a lambda with a body in braces.
    for (let brace = around(start); brace >= 0; brace = around(brace)) {
      if (tokens[brace]!.text !== '{') continue;
      if (tokens[brace - 1]?.text === '->' && !isCase(brace - 1))
        return ofLambda(brace - 1);
    }
    return targetType(ctx, start, start, 0);
  }
  return undefined;
}

/**
 * The closer of the call opened at open; when it is not written yet, the token before the
 * ";" or unmatched bracket that ends the unfinished call.
 */
export function callClose(tokens: Token[], open: number): number {
  let depth = 0;
  for (let i = open; i < tokens.length; i++) {
    const text = tokens[i]!.text;
    if (text === '(' || text === '[' || text === '{') depth++;
    else if (text === ')' || text === ']' || text === '}') {
      depth--;
      if (depth === 0) return text === ')' ? i : i - 1;
      if (depth < 0) return i - 1;
    } else if (text === ';' && depth === 1) return i - 1;
  }
  return tokens.length - 1;
}

/** The callee of the call opened at open: its name, explicit type arguments and whether it is "new". */
function callee(tokens: Token[], open: number) {
  let nameIndex = open - 1;
  let typeArgs: JType[] | undefined;
  if (tokens[nameIndex]?.text === '>') {
    const lt = openerOf(tokens, nameIndex);
    typeArgs = readTypeArguments(tokens, lt)?.args;
    nameIndex = lt - 1;
  }
  if (tokens[nameIndex]?.kind !== 'ident') return undefined;
  let typeStart = nameIndex;
  while (
    tokens[typeStart - 1]?.text === '.' &&
    tokens[typeStart - 2]?.kind === 'ident'
  )
    typeStart -= 2;
  const isNew = tokens[typeStart - 1]?.text === 'new';
  return { nameIndex, typeArgs, isNew, typeStart };
}

/**
 * The type expected for argument argIndex of the call opened at open, with the method's (or
 * diamond constructor's) type variables bound from the other arguments and from what the
 * call itself is expected to be: Collectors.groupingBy(w -> …) inside stream.collect(…).
 */
export function expectedArgumentType(
  ctx: InferContext,
  open: number,
  argIndex: number,
  depth = 0,
  forLambda = false,
  /** What the call standing there is declared to give, when that is what is asked about. */
  given?: JType,
): JType | undefined {
  if (depth > 5) return undefined;
  /** Asked for what stands inside the argument, not to be shown: only what is known counts. */
  const forInner = forLambda || depth > 0;
  const tokens = ctx.model.tokens;
  const call = callee(tokens, open);
  if (!call) return undefined;
  const close = callClose(tokens, open);
  const args = splitArguments(
    tokens,
    open,
    close + (tokens[close]?.text === ')' ? 0 : 1),
  );
  const inference = new Inference(
    {
      ...ctx,
      offset: tokens[open]?.start ?? ctx.offset,
      depth: (ctx.depth ?? 0) + 1,
    },
    tokens,
  );
  const exprStart = call.isNew
    ? call.typeStart - 1
    : chainStart(tokens, call.nameIndex + 1);
  if (call.isNew) {
    const name = tokens
      .slice(call.typeStart, call.nameIndex + 1)
      .map(({ text }) => text)
      .join('');
    const info = ctx.universe.resolve(name, ctx.offset);
    if (!info) return undefined;
    const matching = ctx.universe
      .constructors(info)
      .filter((params) => params.length === args.length);
    const params =
      (forLambda
        ? matching.find(
            (candidate) =>
              candidate[argIndex] &&
              ctx.universe.functionalMethod(
                capture(candidate[argIndex]!.type),
                ctx.offset,
              ),
          )
        : given &&
          matching.find(
            (candidate) =>
              candidate[argIndex] &&
              passing(
                ctx.universe,
                candidate[argIndex]!.type,
                given,
                ctx.offset,
              ) === 1,
          )) ?? matching[0];
    const type = params?.[argIndex]?.type;
    if (!type) return undefined;
    const bindings = new Map<string, JType>();
    if (call.typeArgs?.length) {
      info.typeParams.forEach((param, index) => {
        const arg = call.typeArgs![index];
        if (arg) bindings.set(param.name, arg);
      });
    } else if (info.typeParams.length) {
      const vars = new Set(info.typeParams.map(({ name: param }) => param));
      const target = targetType(ctx, exprStart, close, depth);
      if (target) {
        const self = simpleType(
          info.name,
          info.typeParams.map(({ name: param }) => simpleType(param)),
        );
        const viewed = ctx.universe.asSuper(self, target.name, ctx.offset);
        if (viewed)
          unify(ctx.universe, viewed, target, vars, bindings, ctx.offset);
      }
      args.forEach((arg, index) => {
        if (index === argIndex || isFunctionalArg(tokens, arg)) return;
        const argType = inference.valueType(arg);
        const param = params![index];
        if (argType && param)
          unify(ctx.universe, param.type, argType, vars, bindings, ctx.offset);
      });
    }
    return substitute(
      type,
      forInner ? withUnknown(info.typeParams, bindings) : bindings,
    );
  }
  let owner: Inferred | undefined;
  if (tokens[call.nameIndex - 1]?.text === '.') {
    owner = inference.range(
      chainStart(tokens, call.nameIndex - 1),
      call.nameIndex - 1,
    );
    if (!owner) return undefined;
  }
  const method = inference.overload(
    owner,
    tokens[call.nameIndex]!.text,
    open,
    close + (tokens[close]?.text === ')' ? 0 : 1),
  );
  if (!method) return undefined;
  const param = method.params[Math.min(argIndex, method.params.length - 1)];
  if (!param) return undefined;
  let type =
    param.varargs && argIndex >= method.params.length - 1
      ? elementType(param.type)
      : param.type;
  if (method.typeParams.length) {
    const vars = new Set(method.typeParams.map(({ name }) => name));
    const bindings = new Map<string, JType>();
    if (call.typeArgs?.length) {
      method.typeParams.forEach((typeParam, index) => {
        const arg = call.typeArgs![index];
        if (arg) bindings.set(typeParam.name, arg);
      });
    }
    // What the call around asks for comes first: Collectors.counting() beside the lambda of
    // groupingBy knows only from there that it counts Runs, and not Objects.
    const asked = new Map<string, JType>();
    const target = targetType(ctx, exprStart, close, depth, method.returnType);
    if (target)
      unify(ctx.universe, method.returnType, target, vars, asked, ctx.offset);
    const unknown = new Map([...vars].map((name) => [name, unknownType]));
    args.forEach((arg, index) => {
      if (index === argIndex || isFunctionalArg(tokens, arg)) return;
      const other = method.params[Math.min(index, method.params.length - 1)];
      const argType = inference.valueType(
        arg,
        other &&
          substitute(other.type, new Map([...unknown, ...asked, ...bindings])),
      );
      if (argType && other)
        unify(ctx.universe, other.type, argType, vars, bindings, ctx.offset);
    });
    const known = new Map([...asked, ...bindings]);
    type = substitute(
      type,
      forInner ? withUnknown(method.typeParams, known) : known,
    );
  }
  return type;
}

/** A type variable nothing is known of is no type: not the person's class called A either. */
function withUnknown(
  typeParams: { name: string }[],
  bindings: Map<string, JType>,
) {
  return new Map([
    ...typeParams.map(({ name }) => [name, unknownType] as const),
    // Collector<T, ?, List<T>>: some type, not said which.
    ...[...bindings].map(
      ([name, type]) =>
        [name, type.wildcard === 'any' ? unknownType : type] as const,
    ),
  ]);
}

/** What the expression in tokens start..end must be: an argument, an initializer or a returned value. */
function targetType(
  ctx: InferContext,
  start: number,
  end: number,
  depth: number,
  given?: JType,
): JType | undefined {
  const tokens = ctx.model.tokens;
  const before = tokens[start - 1]?.text;
  const after = tokens[end + 1]?.text;
  if (before === '=') {
    const name = tokens[start - 2];
    if (name?.kind === 'ident') {
      const local = ctx.model.locals.find(
        ({ nameStart }) => nameStart === name.start,
      );
      if (local) return local.type ?? undefined;
      const field = ctx.model.classes
        .flatMap(({ declaredFields }) => declaredFields)
        .find(({ nameStart }) => nameStart === name.start);
      if (field) return field.type;
    }
    const assigned = inferChain(
      { ...ctx, depth: (ctx.depth ?? 0) + 1 },
      chainStart(tokens, start - 1),
      start - 1,
    );
    return assigned?.kind === 'value' ? assigned.type : undefined;
  }
  if (before === 'return') {
    const cls = classAt(ctx.model, tokens[start]?.start ?? ctx.offset);
    const method = cls?.declaredMethods.find(
      ({ bodyStart, bodyEnd }) =>
        bodyStart < tokens[start]!.start && tokens[start]!.start <= bodyEnd,
    );
    return method && !method.isConstructor ? method.returnType : undefined;
  }
  if (
    (before === '(' || before === ',') &&
    (after === ')' || after === ',' || after === undefined || after === ';')
  ) {
    let level = 0;
    let index = 0;
    for (let j = start - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === ')' || text === ']' || text === '}') level++;
      else if (text === '(' || text === '[' || text === '{') {
        if (level === 0) {
          if (text !== '(') return undefined;
          return expectedArgumentType(ctx, j, index, depth + 1, false, given);
        }
        level--;
      } else if (text === ',' && level === 0) index++;
      else if (text === ';' && level === 0) return undefined;
    }
  }
  return undefined;
}

/** The type (or class) of the expression chain in tokens from..to. */
export function inferChain(
  ctx: InferContext,
  from: number,
  to: number,
): Inferred | undefined {
  return new Inference(ctx, ctx.model.tokens).range(from, to);
}

/** The type of the whole expression in tokens from..to (operators, ternaries, casts). */
export function expressionType(
  ctx: InferContext,
  from: number,
  to: number,
): JType | undefined {
  return new Inference(ctx, ctx.model.tokens).expression(from, to);
}

/** The method a call resolves to, for parameter info. */
export function resolveCall(
  ctx: InferContext,
  nameIndex: number,
): { method: ResolvedMethod; candidates: ResolvedMethod[] } | undefined {
  const tokens = ctx.model.tokens;
  const open = nameIndex + 1;
  const inference = new Inference(ctx, tokens);
  let owner: Inferred | undefined;
  if (tokens[nameIndex - 1]?.text === '.') {
    owner = inference.range(chainStart(tokens, nameIndex - 1), nameIndex - 1);
    if (!owner) return undefined;
  }
  const close = callClose(tokens, open);
  const end = tokens[close]?.text === ')' ? close : close + 1;
  const candidates = inference.candidates(owner, tokens[nameIndex]!.text);
  if (!candidates.length) return undefined;
  // While the arguments are being typed, the first overload that can take them.
  const argCount =
    end - open > 1 ? splitArguments(tokens, open, end).length : 0;
  const method =
    inference.overload(owner, tokens[nameIndex]!.text, open, end) ??
    candidates.find(({ params }) => params.length >= argCount) ??
    candidates[0]!;
  return { method, candidates };
}

export { readTypeArguments };
