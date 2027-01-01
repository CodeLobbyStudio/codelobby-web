/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import {
  constantText,
  readParams,
  readTypeParams,
  type ClassInfo,
  type ClassKind,
  type FieldInfo,
  type MethodInfo,
  type Param,
  type TypeParam,
} from './jdk';
import { codeTokens, tokenize, type Token } from './lexer';
import {
  expressionTypeArgsEnd,
  expressionTypeArgsStart,
  readType,
  simpleType,
  skipBalanced,
  type JType,
} from './types';

/**
 * A forgiving structural reading of one Java file: its classes, members and local variables
 * with their scopes. Unfinished code (the usual state while typing) is skipped token by token
 * instead of failing, so completion keeps working mid-statement.
 */

export type LocalKind =
  'local' | 'param' | 'foreach' | 'catch' | 'resource' | 'pattern' | 'lambda';

export type LocalVar = {
  name: string;
  /** Declared type; null for var and untyped lambda parameters. */
  type: JType | null;
  kind: LocalKind;
  /** Visible from here (just after its name)… */
  from: number;
  /** …to here (end of the enclosing block or statement). */
  to: number;
  nameStart: number;
  /** Token range of the initializer (var) or of the iterated expression (for-each). */
  source?: [number, number];
  /** For "var" inside a record pattern, Point(var x, var y): the record and which part of it. */
  part?: { record: JType; index: number };
  /** For lambda parameters: the call the lambda is an argument of. */
  lambda?: {
    open: number;
    argIndex: number;
    paramIndex: number;
    /** Where the lambda begins, when it is no argument of a call itself. */
    start?: number;
  };
};

export type MethodDecl = MethodInfo & {
  nameStart: number;
  bodyStart: number;
  bodyEnd: number;
  isConstructor: boolean;
  isPrivate: boolean;
  /** Token index of the parameter list's "(". */
  paramsOpen: number;
};

export type FieldDecl = FieldInfo & { nameStart: number; isPrivate: boolean };

export type ClassDecl = ClassInfo & {
  nameStart: number;
  /** Offsets of "{" and "}" of the body. */
  bodyStart: number;
  bodyEnd: number;
  outer?: ClassDecl;
  declaredMethods: MethodDecl[];
  declaredFields: FieldDecl[];
  enumConstants: string[];
  /** Record components, in order. */
  components: Param[];
};

export type ImportDecl = {
  name: string;
  isStatic: boolean;
  isWildcard: boolean;
  start: number;
  end: number;
};

export type FileModel = {
  source: string;
  tokens: Token[];
  /** All tokens, comments included (for highlighting and "inside a comment" checks). */
  allTokens: Token[];
  packageName?: string;
  packageEnd?: number;
  imports: ImportDecl[];
  classes: ClassDecl[];
  locals: LocalVar[];
  /** Type parameters of classes and generic methods, with the range they apply to. */
  typeParams: { name: string; from: number; to: number }[];
};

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
  'non',
  'permits',
]);

const typeKinds = new Set(['class', 'interface', 'enum', 'record']);

class Reader {
  tokens: Token[];
  model: FileModel;

  constructor(source: string) {
    const allTokens = tokenize(source);
    this.tokens = codeTokens(allTokens);
    this.model = {
      source,
      tokens: this.tokens,
      allTokens,
      imports: [],
      classes: [],
      locals: [],
      typeParams: [],
    };
  }

  text(i: number) {
    return this.tokens[i]?.text;
  }

  start(i: number) {
    return this.tokens[i]?.start ?? this.model.source.length;
  }

  end(i: number) {
    return this.tokens[i]?.end ?? this.model.source.length;
  }

  /** Index of the token that closes the bracket at i (or the last token). */
  close(i: number) {
    return Math.min(skipBalanced(this.tokens, i) - 1, this.tokens.length - 1);
  }

  read() {
    let i = 0;
    const t = this.tokens;
    while (i < t.length) {
      if (this.text(i) === 'package') {
        let name = '';
        let j = i + 1;
        while (j < t.length && this.text(j) !== ';') name += this.text(j++);
        this.model.packageName = name;
        this.model.packageEnd = this.end(j);
        i = j + 1;
        continue;
      }
      if (this.text(i) === 'import') {
        let j = i + 1;
        const isStatic = this.text(j) === 'static';
        if (isStatic) j++;
        let name = '';
        while (
          j < t.length &&
          this.text(j) !== ';' &&
          this.text(j) !== 'import'
        )
          name += this.text(j++);
        this.model.imports.push({
          name: name.replace(/\.\*$/, ''),
          isStatic,
          isWildcard: name.endsWith('.*'),
          start: this.start(i),
          end: this.end(this.text(j) === ';' ? j : j - 1),
        });
        i = this.text(j) === ';' ? j + 1 : j;
        continue;
      }
      const next = this.typeDeclaration(i, undefined);
      i = next > i ? next : i + 1;
    }
  }

  /** Skips modifiers and annotations; returns the first index after them. */
  modifiers(i: number, found?: Set<string>) {
    for (;;) {
      const text = this.text(i);
      if (text === '@' && this.text(i + 1) !== 'interface') {
        i += 2;
        while (this.text(i) === '.') i += 2;
        if (this.text(i) === '(') i = this.close(i) + 1;
        continue;
      }
      if (
        text === 'non' &&
        this.text(i + 1) === '-' &&
        this.text(i + 2) === 'sealed'
      ) {
        i += 3;
        continue;
      }
      if (text && modifierWords.has(text) && text !== 'permits') {
        found?.add(text);
        i++;
        continue;
      }
      return i;
    }
  }

  /** Reads a class/interface/enum/record at i (after modifiers); returns the index after it. */
  typeDeclaration(i: number, outer: ClassDecl | undefined): number {
    const modifiers = new Set<string>();
    let j = this.modifiers(i, modifiers);
    let kind = this.text(j) as ClassKind;
    if (this.text(j) === '@' && this.text(j + 1) === 'interface') {
      kind = 'annotation';
      j++;
    } else if (!typeKinds.has(this.text(j) ?? '')) {
      return i;
    }
    const nameIndex = j + 1;
    if (this.tokens[nameIndex]?.kind !== 'ident') return nameIndex;
    const name = this.text(nameIndex)!;
    j = nameIndex + 1;
    const typeParams = readTypeParams(this.tokens, j);
    j = typeParams.next;
    let components: Param[] = [];
    if (kind === 'record' && this.text(j) === '(') {
      const parsed = readParams(this.tokens, j);
      components = parsed.params;
      j = parsed.next;
    }
    const supertypes: JType[] = [];
    while (j < this.tokens.length && this.text(j) !== '{') {
      const word = this.text(j);
      if (
        word === 'extends' ||
        word === 'implements' ||
        word === ',' ||
        word === 'permits'
      ) {
        const parsed = readType(this.tokens, j + 1);
        if (parsed) {
          if (word !== 'permits') supertypes.push(parsed.type);
          j = parsed.next;
          continue;
        }
      }
      if (word === ';' || word === '}') return j;
      j++;
    }
    const bodyOpen = j;
    const bodyClose = this.close(bodyOpen);
    const qualified = outer
      ? `${outer.qualified}.${name}`
      : this.model.packageName
        ? `${this.model.packageName}.${name}`
        : name;
    const cls: ClassDecl = {
      name: outer ? `${outer.name}.${name}` : name,
      qualified,
      pkg: this.model.packageName ?? '',
      kind,
      isAbstract: modifiers.has('abstract') || kind === 'interface',
      isFinal: modifiers.has('final'),
      typeParams: typeParams.params,
      supertypes:
        kind === 'enum'
          ? [simpleType('Enum', [simpleType(name)]), ...supertypes]
          : kind === 'record'
            ? [simpleType('Record'), ...supertypes]
            : supertypes,
      methods: [],
      fields: [],
      constructors: [],
      nameStart: this.start(nameIndex),
      bodyStart: this.start(bodyOpen),
      bodyEnd:
        this.text(bodyClose) === '}'
          ? this.start(bodyClose)
          : this.model.source.length,
      outer,
      declaredMethods: [],
      declaredFields: [],
      enumConstants: [],
      components,
    };
    this.model.classes.push(cls);
    for (const param of typeParams.params) {
      this.model.typeParams.push({
        name: param.name,
        from: cls.nameStart,
        to: cls.bodyEnd,
      });
    }
    for (const component of components) {
      this.addField(
        cls,
        component.name,
        component.type,
        false,
        true,
        this.start(nameIndex),
        true,
      );
      this.addMethod(cls, {
        name: component.name,
        params: [],
        returnType: component.type,
        typeParams: [],
        isStatic: false,
        isAbstract: false,
        owner: cls.name,
        nameStart: cls.nameStart,
        bodyStart: cls.nameStart,
        bodyEnd: cls.nameStart,
        isConstructor: false,
        isPrivate: false,
        paramsOpen: -1,
      });
    }
    if (kind === 'enum') {
      for (const [method, params, returnType] of [
        ['values', [], simpleType(name, [], 1)],
        [
          'valueOf',
          [{ type: simpleType('String'), name: 'name' }],
          simpleType(name),
        ],
      ] as const) {
        this.addMethod(cls, {
          name: method,
          params: [...params],
          returnType,
          typeParams: [],
          isStatic: true,
          isAbstract: false,
          owner: cls.name,
          nameStart: cls.nameStart,
          bodyStart: cls.nameStart,
          bodyEnd: cls.nameStart,
          isConstructor: false,
          isPrivate: false,
          paramsOpen: -1,
        });
      }
    }
    this.classBody(bodyOpen, bodyClose, cls);
    return bodyClose + 1;
  }

  addField(
    cls: ClassDecl,
    name: string,
    type: JType,
    isStatic: boolean,
    isFinal: boolean,
    nameStart: number,
    isPrivate = false,
  ) {
    const field: FieldDecl = {
      name,
      type,
      isStatic,
      isFinal,
      owner: cls.name,
      nameStart,
      isPrivate,
    };
    cls.fields.push(field);
    cls.declaredFields.push(field);
  }

  addMethod(cls: ClassDecl, method: MethodDecl) {
    if (method.isConstructor) cls.constructors.push(method.params);
    else cls.methods.push(method);
    cls.declaredMethods.push(method);
  }

  classBody(open: number, close: number, cls: ClassDecl) {
    let i = open + 1;
    if (cls.kind === 'enum') {
      while (i < close && this.text(i) !== ';') {
        if (this.tokens[i]?.kind === 'ident' && this.text(i) !== '@') {
          const name = this.text(i)!;
          const constant = i;
          cls.enumConstants.push(name);
          this.addField(
            cls,
            name,
            simpleType(cls.name),
            true,
            true,
            this.start(i),
          );
          i++;
          if (this.text(i) === '(') {
            const end = this.close(i);
            this.block(i, end, [], true);
            i = end + 1;
          }
          // PLUS { int apply(int a, int b) { … } }: a class of its own.
          if (this.text(i) === '{') {
            const end = this.close(i);
            this.anonymousClass(simpleType(cls.name), i, end, constant);
            i = end + 1;
          }
          if (this.text(i) === ',') i++;
          continue;
        }
        if (this.text(i) === '@') {
          i = this.modifiers(i);
          continue;
        }
        break;
      }
      if (this.text(i) === ';') i++;
    }
    while (i < close) {
      const next = this.member(i, close, cls);
      i = next > i ? next : i + 1;
    }
  }

  /** The exceptions a method or a constructor declares after its parameters. */
  throwsAt(i: number): JType[] | undefined {
    if (this.text(i) !== 'throws') return undefined;
    const throws: JType[] = [];
    for (let t = i + 1; ; t++) {
      const thrown = readType(this.tokens, t);
      if (!thrown) break;
      throws.push(thrown.type);
      t = thrown.next;
      if (this.text(t) !== ',') break;
    }
    return throws.length ? throws : undefined;
  }

  member(i: number, close: number, cls: ClassDecl): number {
    if (this.text(i) === ';') return i + 1;
    const modifiers = new Set<string>();
    let j = this.modifiers(i, modifiers);
    if (this.text(j) === '{') {
      const end = this.close(j);
      this.block(j, end, []);
      return end + 1;
    }
    if (
      typeKinds.has(this.text(j) ?? '') ||
      (this.text(j) === '@' && this.text(j + 1) === 'interface')
    ) {
      // From its modifiers on: an abstract class inside another is abstract too.
      const nested = this.typeDeclaration(i, cls);
      return nested > j ? nested : j + 1;
    }
    const typeParamsFrom = this.start(j);
    const typeParams = readTypeParams(this.tokens, j);
    j = typeParams.next;
    const simple = cls.name.slice(cls.name.lastIndexOf('.') + 1);
    // Constructor: the class name followed by "(" (a compact record constructor has no "(").
    if (
      this.text(j) === simple &&
      (this.text(j + 1) === '(' ||
        (cls.kind === 'record' && this.text(j + 1) === '{'))
    ) {
      const params =
        this.text(j + 1) === '('
          ? readParams(this.tokens, j + 1)
          : { params: cls.components, next: j + 1 };
      let k = params.next;
      while (k < close && this.text(k) !== '{' && this.text(k) !== ';') k++;
      const bodyEnd = this.text(k) === '{' ? this.close(k) : k;
      const method: MethodDecl = {
        name: simple,
        params: params.params,
        throws: this.throwsAt(params.next),
        returnType: simpleType(cls.name),
        typeParams: typeParams.params,
        isStatic: false,
        isAbstract: false,
        owner: cls.name,
        nameStart: this.start(j),
        bodyStart: this.start(k),
        bodyEnd: this.end(bodyEnd),
        isConstructor: true,
        isPrivate: modifiers.has('private'),
        paramsOpen: j + 1,
      };
      this.addMethod(cls, method);
      if (this.text(k) === '{') {
        this.paramLocals(method, j + 1, k, bodyEnd);
        this.block(k, bodyEnd, []);
      }
      return bodyEnd + 1;
    }
    const type = readType(this.tokens, j);
    if (!type || this.tokens[type.next]?.kind !== 'ident') {
      return this.skipStatement(i, close);
    }
    j = type.next;
    const nameIndex = j;
    const name = this.text(j)!;
    if (this.text(j + 1) === '(') {
      const params = readParams(this.tokens, j + 1);
      let k = params.next;
      // An annotation's int[] ids() default {}: a value in braces, no body.
      const valued = this.text(k) === 'default';
      while (
        k < close &&
        (valued || this.text(k) !== '{') &&
        this.text(k) !== ';' &&
        this.text(k) !== '}'
      )
        k = ['{', '('].includes(this.text(k)!) ? this.close(k) + 1 : k + 1;
      const hasBody = this.text(k) === '{';
      const bodyEnd = hasBody ? this.close(k) : k;
      const method: MethodDecl = {
        name,
        params: params.params,
        throws: this.throwsAt(params.next),
        returnType: type.type,
        typeParams: typeParams.params,
        isStatic: modifiers.has('static'),
        isAbstract:
          modifiers.has('abstract') ||
          ((cls.kind === 'interface' || cls.kind === 'annotation') && !hasBody),
        owner: cls.name,
        nameStart: this.start(nameIndex),
        bodyStart: this.start(k),
        bodyEnd: this.end(bodyEnd),
        isConstructor: false,
        isPrivate: modifiers.has('private'),
        paramsOpen: j + 1,
      };
      this.addMethod(cls, method);
      for (const param of typeParams.params) {
        // From the <T> list on: the return type and parameter types use them too.
        this.model.typeParams.push({
          name: param.name,
          from: typeParamsFrom,
          to: method.bodyEnd,
        });
      }
      if (hasBody) {
        this.paramLocals(method, j + 1, k, bodyEnd);
        this.block(k, bodyEnd, []);
      }
      return bodyEnd + 1;
    }
    // Field declarators: a, b = 1, c[] = {...};
    const isStatic = modifiers.has('static') || cls.kind === 'interface';
    const isFinal = modifiers.has('final') || cls.kind === 'interface';
    while (j < close && this.tokens[j]?.kind === 'ident') {
      let fieldType = type.type;
      const fieldName = this.text(j)!;
      const fieldStart = this.start(j);
      j++;
      while (this.text(j) === '[' && this.text(j + 1) === ']') {
        fieldType = { ...fieldType, dims: fieldType.dims + 1 };
        j += 2;
      }
      this.addField(
        cls,
        fieldName,
        fieldType,
        isStatic,
        isFinal,
        fieldStart,
        modifiers.has('private'),
      );
      if (this.text(j) === '=') {
        const end = this.expressionEnd(j + 1, close);
        this.block(j, end, [], true);
        if (isStatic && isFinal && end > j + 1) {
          const value = constantText(
            this.model.source.slice(this.start(j + 1), this.end(end - 1)),
          );
          if (value)
            cls.declaredFields[cls.declaredFields.length - 1]!.value = value;
        }
        j = end;
      }
      if (this.text(j) === ',') {
        j++;
        continue;
      }
      break;
    }
    return this.text(j) === ';' ? j + 1 : j;
  }

  /** Index of the "," or ";" ending an initializer at depth 0 (or close). */
  expressionEnd(i: number, close: number) {
    let j = i;
    while (j < close) {
      const text = this.text(j);
      if (text === ',' || text === ';') return j;
      const generic =
        text === '<' ? expressionTypeArgsEnd(this.tokens, j) : undefined;
      if (generic) {
        j = generic;
        continue;
      }
      if (text === '(' || text === '[' || text === '{') {
        j = this.close(j) + 1;
        continue;
      }
      if (text === ')' || text === ']' || text === '}') return j;
      j++;
    }
    return close;
  }

  skipStatement(i: number, close: number) {
    let j = i;
    while (j < close) {
      const text = this.text(j);
      if (text === ';') return j + 1;
      if (text === '{') return this.close(j) + 1;
      if (text === '(' || text === '[') {
        j = this.close(j) + 1;
        continue;
      }
      j++;
    }
    return close;
  }

  paramLocals(
    method: MethodDecl,
    open: number,
    bodyOpen: number,
    bodyClose: number,
  ) {
    let i = open + 1;
    for (const param of method.params) {
      while (i < bodyOpen && this.text(i) !== param.name) i++;
      this.model.locals.push({
        name: param.name,
        type: param.type,
        kind: 'param',
        from: this.start(bodyOpen),
        to: this.end(bodyClose),
        nameStart: this.start(i),
      });
      i++;
    }
  }

  /** End offset of the statement starting at token i (a block, or up to its ";"). */
  statementEnd(i: number, close: number): number {
    if (this.text(i) === '{') return this.close(i);
    let j = i;
    // if (…) a; else b; is one statement: how many "if"s still wait for their "else".
    let ifs = 0;
    while (j < close) {
      const text = this.text(j);
      if (text === 'if') ifs++;
      if (text === ';') {
        if (ifs === 0 || this.text(j + 1) !== 'else') return j;
        ifs--;
        j += 2;
        continue;
      }
      if (text === '(' || text === '[') {
        j = this.close(j) + 1;
        continue;
      }
      if (text === '{') {
        j = this.close(j) + 1;
        // return switch (x) { … } + b; and new Shape() { … }.area(); go on too.
        if (/^([.?:;,]|[+\-*/%&|^<>=!]+)$/.test(this.text(j) ?? '')) {
          if (!['++', '--', '!'].includes(this.text(j)!)) continue;
        }
        // if/else chains and try/catch continue after a block.
        if (!['else', 'catch', 'finally'].includes(this.text(j) ?? ''))
          return j - 1;
        if (this.text(j) === 'else') ifs--;
        continue;
      }
      if (text === '}') return j - 1;
      j++;
    }
    return close;
  }

  /**
   * Local declarations inside tokens open..close (a block, or an initializer when
   * expression is true), with nested blocks, loops, catches and lambdas.
   */
  block(open: number, close: number, _scopes: number[], expression = false) {
    const t = this.tokens;
    const scopeEndAt = (index: number) => {
      // The innermost "{" … "}" containing index, within this block.
      let depth = 0;
      for (let j = index; j <= close; j++) {
        const text = this.text(j);
        if (text === '{') depth++;
        else if (text === '}') {
          if (depth === 0) return this.start(j);
          depth--;
        }
      }
      return this.end(close);
    };
    /** In an initializer statements stand only inside a lambda's braces or a switch: up to here. */
    let statementsTo = expression ? -1 : close;
    /** The arrows of case labels: no lambdas. */
    const caseArrows = new Set<number>();
    for (let i = open + 1; i < close; i++) {
      const token = t[i]!;
      const previous = this.text(i - 1);
      // Local and anonymous classes keep their own members.
      if (
        typeKinds.has(token.text) &&
        this.tokens[i + 1]?.kind === 'ident' &&
        this.text(i - 1) !== '.'
      ) {
        let from = i;
        while (
          ['abstract', 'final', 'static'].includes(this.text(from - 1) ?? '')
        )
          from--;
        const next = this.typeDeclaration(
          from,
          this.enclosingClass(token.start),
        );
        if (next > i) {
          i = next - 1;
          continue;
        }
      }
      // Anonymous class: new Type(…) { members }.
      if (token.text === 'new') {
        const type = readType(t, i + 1);
        if (type && this.text(type.next) === '(') {
          const argsClose = this.close(type.next);
          if (this.text(argsClose + 1) === '{') {
            const bodyClose = this.close(argsClose + 1);
            this.anonymousClass(type.type, argsClose + 1, bodyClose, i);
            i = bodyClose;
            continue;
          }
        }
      }
      if (token.text === 'for' && this.text(i + 1) === '(') {
        const headerClose = this.close(i + 1);
        const bodyEnd = this.end(this.statementEnd(headerClose + 1, close));
        let j = this.modifiers(i + 2);
        const type = readType(t, j);
        if (type && t[type.next]?.kind === 'ident') {
          const name = t[type.next]!;
          if (this.text(type.next + 1) === ':') {
            this.model.locals.push({
              name: name.text,
              type: type.type.name === 'var' ? null : type.type,
              kind: 'foreach',
              from: name.end,
              to: bodyEnd,
              nameStart: name.start,
              source: [type.next + 2, headerClose],
            });
          } else {
            j = type.next;
            while (t[j]?.kind === 'ident') {
              const declarator = t[j]!;
              const initEnd =
                this.text(j + 1) === '='
                  ? this.expressionEnd(j + 2, headerClose)
                  : j + 1;
              this.model.locals.push({
                name: declarator.text,
                type: type.type.name === 'var' ? null : type.type,
                kind: 'local',
                from: declarator.end,
                to: bodyEnd,
                nameStart: declarator.start,
                source: this.text(j + 1) === '=' ? [j + 2, initEnd] : undefined,
              });
              j = initEnd;
              if (this.text(j) === ',') j++;
              else break;
            }
          }
        }
        continue;
      }
      if (token.text === 'catch' && this.text(i + 1) === '(') {
        const headerClose = this.close(i + 1);
        const name = t[headerClose - 1];
        const type = readType(t, this.modifiers(i + 2));
        if (name?.kind === 'ident' && type) {
          const blockClose =
            this.text(headerClose + 1) === '{'
              ? this.close(headerClose + 1)
              : headerClose;
          this.model.locals.push({
            name: name.text,
            type: type.type,
            kind: 'catch',
            from: name.end,
            to: this.end(blockClose),
            nameStart: name.start,
          });
        }
        continue;
      }
      if (token.text === 'try' && this.text(i + 1) === '(') {
        const headerClose = this.close(i + 1);
        const blockClose =
          this.text(headerClose + 1) === '{'
            ? this.close(headerClose + 1)
            : headerClose;
        let j = i + 2;
        while (j < headerClose) {
          const type = readType(t, this.modifiers(j));
          if (
            type &&
            t[type.next]?.kind === 'ident' &&
            this.text(type.next + 1) === '='
          ) {
            const name = t[type.next]!;
            const initEnd = this.expressionEnd(type.next + 2, headerClose);
            this.model.locals.push({
              name: name.text,
              type: type.type.name === 'var' ? null : type.type,
              kind: 'resource',
              from: name.end,
              to: this.end(blockClose),
              nameStart: name.start,
              source: [type.next + 2, initEnd],
            });
            j = initEnd + 1;
          } else {
            j++;
          }
        }
        continue;
      }
      if (token.text === 'instanceof') {
        this.patternLocals(
          i + 1,
          Math.min(scopeEndAt(i), this.patternEnd(i, close)),
        );
        continue;
      }
      if (token.text === 'case') {
        caseArrows.add(this.caseLabel(i, close));
        continue;
      }
      if (token.text === '->') {
        if (!caseArrows.has(i)) this.lambda(i, close);
        if (this.text(i + 1) === '{')
          statementsTo = Math.max(statementsTo, this.close(i + 1));
        continue;
      }
      if (token.text === 'switch' && this.text(i + 1) === '(') {
        const body = this.close(i + 1) + 1;
        if (this.text(body) === '{')
          statementsTo = Math.max(statementsTo, this.close(body));
      }
      const statementStart =
        i <= statementsTo &&
        (previous === '{' ||
          previous === ';' ||
          previous === '}' ||
          (previous === ':' && this.isCaseLabelEnd(i - 1)) ||
          (previous === ')' && this.isControlHeader(i - 1)) ||
          previous === 'else' ||
          previous === 'do');
      if (!statementStart) continue;
      let j = this.modifiers(i);
      if (this.text(j) === 'yield' || this.text(j) === 'record') continue;
      const type = readType(t, j);
      if (!type || t[type.next]?.kind !== 'ident') continue;
      const after = this.text(type.next + 1);
      if (
        !['=', ';', ',', '[', ':'].includes(after ?? '') &&
        type.next + 1 < close
      )
        continue;
      if (after === ':') continue;
      const scopeEnd = scopeEndAt(i);
      j = type.next;
      while (t[j]?.kind === 'ident') {
        const name = t[j]!;
        let declared = type.type;
        let k = j + 1;
        while (this.text(k) === '[' && this.text(k + 1) === ']') {
          declared = { ...declared, dims: declared.dims + 1 };
          k += 2;
        }
        const hasInit = this.text(k) === '=';
        const initEnd = hasInit ? this.expressionEnd(k + 1, close) : k;
        this.model.locals.push({
          name: name.text,
          type: declared.name === 'var' ? null : declared,
          kind: 'local',
          from: name.end,
          to: scopeEnd,
          nameStart: name.start,
          source: hasInit ? [k + 1, initEnd] : undefined,
        });
        j = initEnd;
        if (this.text(j) === ',') j++;
        else break;
      }
    }
  }

  /**
   * The variables of the pattern at i, seen up to `to`: Type name, or those of a record's parts,
   * Point(int x, var y). Returns the index after the pattern (i when there is none).
   */
  patternLocals(i: number, to: number, part?: LocalVar['part']): number {
    const type = readType(this.tokens, this.modifiers(i));
    if (!type) return i;
    let j = type.next;
    if (this.text(j) === '(') {
      const close = this.close(j);
      j++;
      for (let index = 0; j < close; index++) {
        const next = this.patternLocals(j, to, { record: type.type, index });
        if (next === j || this.text(next) !== ',') break;
        j = next + 1;
      }
      return close + 1;
    }
    const name = this.tokens[j];
    if (name?.kind !== 'ident') return j;
    const unnamed = type.type.name === 'var';
    this.model.locals.push({
      name: name.text,
      type: unnamed ? null : type.type,
      kind: 'pattern',
      from: name.end,
      to,
      nameStart: name.start,
      part: unnamed ? part : undefined,
    });
    return j + 1;
  }

  /**
   * Where the variable of the instanceof at i is known no more: after "if (o instanceof Dog d)" only
   * in what the if does, after "if (!(o instanceof Dog d)) return;" to the end of the block.
   */
  patternEnd(i: number, close: number): number {
    let depth = 0;
    for (let j = i - 1; j >= 0; j--) {
      const text = this.text(j)!;
      if (text === ')' || text === ']' || text === '}') depth++;
      else if (text === '(' || text === '[' || text === '{') {
        if (depth-- > 0) continue;
        depth = 0;
        const before = this.text(j - 1);
        if (text === '(' && before === '!') break;
        if (text === '(' && ['if', 'while', 'for'].includes(before ?? '')) {
          const body = this.close(j) + 1;
          let end = this.statementEnd(body, close);
          if (before === 'if' && this.text(body) !== '{') {
            // if (…) a; else b;: the "else" knows nothing of it.
            let k = body;
            while (k < end && this.text(k) !== ';')
              k = ['(', '[', '{'].includes(this.text(k)!)
                ? this.close(k) + 1
                : k + 1;
            if (this.text(body) !== 'if') end = Math.min(end, k);
          }
          return this.end(end);
        }
        if (text === '{') return this.end(this.statementEnd(i, close));
      } else if (depth === 0 && text === ';')
        return this.end(this.statementEnd(i, close));
    }
    return Infinity;
  }

  /**
   * The case label at i: the variables of its patterns are seen in its guard ("when …") and to the end
   * of its branch. Returns the index of its "->" or ":".
   */
  caseLabel(i: number, close: number): number {
    let end = i + 1;
    let conditionals = 0;
    while (end < close) {
      const text = this.text(end)!;
      if (text === '->' || text === ';' || text === '}') break;
      if (text === '(' || text === '[' || text === '{') {
        end = this.close(end) + 1;
        continue;
      }
      if (
        text === '?' &&
        !['>', ',', 'extends', 'super'].includes(this.text(end + 1) ?? '')
      )
        conditionals++;
      if (text === ':' && conditionals-- <= 0) break;
      end++;
    }
    let to: number;
    if (this.text(end) === '->')
      to = this.end(
        this.text(end + 1) === '{'
          ? this.close(end + 1)
          : this.expressionEnd(end + 1, close),
      );
    else {
      let j = end + 1;
      while (j < close) {
        const text = this.text(j)!;
        if (text === '}' || text === 'case' || text === 'default') break;
        j = ['(', '[', '{'].includes(text) ? this.close(j) + 1 : j + 1;
      }
      to = this.start(j);
    }
    let j = i + 1;
    for (;;) {
      j = this.patternLocals(j, to);
      if (this.text(j) !== ',') break;
      j++;
    }
    return end;
  }

  isCaseLabelEnd(colon: number) {
    for (let j = colon - 1; j >= 0 && j > colon - 12; j--) {
      const text = this.text(j);
      if (text === 'case' || text === 'default') return true;
      if (text === ';' || text === '{' || text === '}' || text === '?')
        return false;
    }
    return false;
  }

  /** Whether the ")" at index closes an if/for/while/switch/catch header. */
  isControlHeader(paren: number) {
    let depth = 0;
    for (let j = paren; j >= 0; j--) {
      const text = this.text(j);
      if (text === ')') depth++;
      else if (text === '(' && --depth === 0) {
        return ['if', 'for', 'while', 'catch', 'synchronized'].includes(
          this.text(j - 1) ?? '',
        );
      }
    }
    return false;
  }

  /** Parameters of the lambda whose arrow is at index, and the call it is passed to. */
  lambda(arrow: number, close: number) {
    const t = this.tokens;
    const params: { name: Token; type: JType | null }[] = [];
    let start = arrow - 1;
    if (this.text(arrow - 1) === ')') {
      let depth = 0;
      let open = arrow - 1;
      for (let j = arrow - 1; j >= 0; j--) {
        if (this.text(j) === ')') depth++;
        else if (this.text(j) === '(' && --depth === 0) {
          open = j;
          break;
        }
      }
      start = open;
      let j = open + 1;
      while (j < arrow - 1) {
        j = this.modifiers(j);
        const type = readType(t, j);
        if (type && t[type.next]?.kind === 'ident') {
          params.push({
            name: t[type.next]!,
            type: type.type.name === 'var' ? null : type.type,
          });
          j = type.next + 1;
        } else if (t[j]?.kind === 'ident') {
          params.push({ name: t[j]!, type: null });
          j++;
        } else {
          j++;
        }
        if (this.text(j) === ',') j++;
      }
    } else if (t[arrow - 1]?.kind === 'ident') {
      params.push({ name: t[arrow - 1]!, type: null });
    } else {
      return;
    }
    // Body: a block, or an expression up to the "," / ")" / ";" that ends it.
    let bodyEnd: number;
    if (this.text(arrow + 1) === '{') {
      bodyEnd = this.end(this.close(arrow + 1));
    } else {
      let j = arrow + 1;
      while (j < close) {
        const text = this.text(j);
        if (text === '(' || text === '[' || text === '{') {
          j = this.close(j) + 1;
          continue;
        }
        if (
          text === ',' ||
          text === ')' ||
          text === ';' ||
          text === '}' ||
          text === ']'
        )
          break;
        j++;
      }
      bodyEnd = this.start(j);
    }
    // The call: walk back to the unclosed "(" before the lambda, counting arguments.
    let open = -1;
    let argIndex = 0;
    let depth = 0;
    for (let j = start - 1; j >= 0; j--) {
      const text = this.text(j);
      const generic =
        text === '>' ? expressionTypeArgsStart(this.tokens, j) : undefined;
      if (generic !== undefined) {
        j = generic;
        continue;
      }
      if (text === ')' || text === ']' || text === '}') depth++;
      else if (text === '(' || text === '[' || text === '{') {
        if (depth === 0) {
          if (text === '(') open = j;
          break;
        }
        depth--;
      } else if (text === ',' && depth === 0) argIndex++;
      else if ([';', '=', '->'].includes(text!) && depth === 0) break;
    }
    const called =
      open >= 0 &&
      (this.tokens[open - 1]?.kind === 'ident' || this.text(open - 1) === '>');
    params.forEach(({ name, type }, paramIndex) => {
      this.model.locals.push({
        name: name.text,
        type,
        kind: 'lambda',
        from: name.end,
        to: bodyEnd,
        nameStart: name.start,
        lambda: called
          ? { open, argIndex, paramIndex }
          : { open: -1, argIndex, paramIndex, start },
      });
    });
  }

  anonymousClass(type: JType, open: number, close: number, newIndex: number) {
    const outer = this.enclosingClass(this.start(newIndex));
    const cls: ClassDecl = {
      name: (outer ? outer.name + '.' : '') + 'new ' + type.name,
      qualified: type.name,
      pkg: this.model.packageName ?? '',
      kind: 'class',
      isAbstract: false,
      isFinal: true,
      typeParams: [],
      supertypes: [type],
      methods: [],
      fields: [],
      constructors: [],
      nameStart: this.start(newIndex),
      bodyStart: this.start(open),
      bodyEnd: this.start(close),
      outer,
      declaredMethods: [],
      declaredFields: [],
      enumConstants: [],
      components: [],
    };
    this.model.classes.push(cls);
    this.classBody(open, close, cls);
  }

  enclosingClass(offset: number) {
    let found: ClassDecl | undefined;
    for (const cls of this.model.classes) {
      if (
        cls.bodyStart < offset &&
        offset <= cls.bodyEnd &&
        (!found || cls.bodyStart > found.bodyStart)
      )
        found = cls;
    }
    return found;
  }
}

export function analyze(source: string): FileModel {
  const reader = new Reader(source);
  reader.read();
  return reader.model;
}

/** The innermost class whose body contains offset. */
export function classAt(
  model: FileModel,
  offset: number,
): ClassDecl | undefined {
  let found: ClassDecl | undefined;
  for (const cls of model.classes) {
    if (
      cls.bodyStart < offset &&
      offset <= cls.bodyEnd &&
      (!found || cls.bodyStart > found.bodyStart)
    )
      found = cls;
  }
  return found;
}

/** The method or constructor (of the innermost class) whose body contains offset. */
export function methodAt(
  model: FileModel,
  offset: number,
): MethodDecl | undefined {
  const cls = classAt(model, offset);
  return cls?.declaredMethods.find(
    ({ bodyStart, bodyEnd }) => bodyStart < offset && offset <= bodyEnd,
  );
}

/** Locals visible at offset; for repeated names the innermost (latest) one wins. */
export function localsAt(model: FileModel, offset: number): LocalVar[] {
  const visible = new Map<string, LocalVar>();
  for (const local of model.locals) {
    if (local.from <= offset && offset <= local.to) {
      const current = visible.get(local.name);
      if (!current || current.from <= local.from)
        visible.set(local.name, local);
    }
  }
  return [...visible.values()];
}

export function typeParamsAt(model: FileModel, offset: number): string[] {
  return model.typeParams
    .filter(({ from, to }) => from <= offset && offset <= to)
    .map(({ name }) => name);
}

export type { TypeParam };
