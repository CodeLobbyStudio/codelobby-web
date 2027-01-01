/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import {
  classAt,
  localsAt,
  methodAt,
  typeParamsAt,
  type ClassDecl,
  type FileModel,
  type MethodDecl,
} from './analyzer';
import { analysis } from './complete';
import {
  jdkClass,
  type ClassInfo,
  type MethodInfo,
  type Param,
  bindingsFor,
} from './jdk';
import { jdkNames } from './jdkData';
import { missingImports } from './imports';
import {
  chainStart,
  expressionType,
  inferChain,
  lambdaTarget,
  openerOf,
  resolveCall,
  splitArguments,
  callClose,
  Universe,
  type InferContext,
} from './infer';
import { isClosed } from './lexer';
import { parseJava } from './parser';
import {
  boxed,
  capture,
  elementType,
  expressionTypeArgsStart,
  isPrimitive,
  readType,
  simpleName,
  simpleType,
  substitute,
  typeString,
  type JType,
} from './types';

/**
 * The errors IntelliJ underlines while typing, found without a language server: syntax
 * errors from the parser, then type and symbol checks. "unresolved" diagnostics are shown
 * as red text (IntelliJ's wrong reference), the rest with a red wavy underline.
 */
export type JavaDiagnostic = {
  from: number;
  to: number;
  message: string;
  severity: 'error' | 'warning';
  style: 'squiggle' | 'unresolved';
};

const knownNames = new Set(
  jdkNames.map(([name]) => name.slice(name.lastIndexOf('.') + 1)),
);
/** A lambda by its tokens: its parameters, its arrow and the token right after its body. */
type Lambda = { start: number; arrow: number; end: number };

const packageRoots = new Set([
  'java',
  'javax',
  'jdk',
  'sun',
  'com',
  'org',
  'net',
  'io',
]);

const numericOrder = [
  'byte',
  'short',
  'char',
  'int',
  'long',
  'float',
  'double',
];
const unboxed: Record<string, string> = {
  Integer: 'int',
  Long: 'long',
  Double: 'double',
  Float: 'float',
  Short: 'short',
  Byte: 'byte',
  Character: 'char',
  Boolean: 'boolean',
};

function widens(from: string, to: string) {
  if (from === to) return true;
  if (from === 'boolean' || to === 'boolean') return false;
  if (to === 'char') return false;
  if (from === 'char') return ['int', 'long', 'float', 'double'].includes(to);
  if (to === 'short' && from !== 'byte') return false;
  return numericOrder.indexOf(from) <= numericOrder.indexOf(to);
}

class Checker {
  readonly model: FileModel;
  readonly universe: Universe;
  readonly out: JavaDiagnostic[] = [];

  constructor(
    readonly source: string,
    readonly project: FileModel[],
  ) {
    this.model = analysis(source);
    this.universe = new Universe(this.model, project);
  }

  get tokens() {
    return this.model.tokens;
  }

  /** Which token starts here (-1: none). Kept: asked for each method and local of the file. */
  tokenAt(start: number) {
    if (!this.starts) {
      this.starts = new Map();
      for (const [index, token] of this.tokens.entries())
        if (!this.starts.has(token.start)) this.starts.set(token.start, index);
    }
    return this.starts.get(start) ?? -1;
  }
  private starts?: Map<number, number>;

  ctx(offset: number): InferContext {
    return { model: this.model, universe: this.universe, offset };
  }

  add(
    from: number,
    to: number,
    message: string,
    style: JavaDiagnostic['style'] = 'squiggle',
  ) {
    // An error between tokens marks the next character, unless the line ends there.
    if (
      from === to &&
      from < this.source.length &&
      !/[\r\n]/.test(this.source[from]!)
    )
      to = from + 1;
    if (
      this.out.some(
        (d) => d.from === from && d.to === to && d.message === message,
      )
    )
      return;
    this.out.push({ from, to, message, severity: 'error', style });
  }

  /** Whether a type name refers to something the editor knows or cannot rule out. */
  typeKnown(name: string, offset: number) {
    if (this.universe.resolve(name, offset)) return true;
    if (typeParamsAt(this.model, offset).includes(name)) return true;
    if (knownNames.has(simpleName(name))) return true;
    // import java.sql.Date: a real class, of a package the editor has no list of.
    return this.model.imports.some(
      (imported) =>
        !imported.isStatic &&
        !imported.isWildcard &&
        simpleName(imported.name) === name &&
        /^javax?\./.test(imported.name) &&
        !this.knownPackage(imported.name),
    );
  }

  /** Whether the editor has the list of classes of the package an import names. */
  knownPackage(imported: string) {
    const pkg = imported.slice(0, imported.lastIndexOf('.') + 1);
    return jdkNames.some(([name]) => name.startsWith(pkg));
  }

  /** The class could inherit members we cannot see (an unknown supertype). */
  openClass(cls: ClassDecl | undefined): boolean {
    for (let current = cls; current; current = current.outer) {
      for (const supertype of current.supertypes) {
        if (supertype.name === 'Enum' || supertype.name === 'Record') continue;
        if (!this.universe.resolve(supertype.name, current.bodyStart + 1))
          return true;
      }
    }
    return false;
  }

  /** Wildcard imports of packages the editor does not know make unknown names possible. */
  hasUnknownWildcard() {
    return this.model.imports.some(
      ({ isWildcard, isStatic, name }) =>
        isWildcard &&
        !isStatic &&
        !jdkNames.some(([qualified]) => qualified.startsWith(name + '.')) &&
        !this.universe.ownClasses().some((cls) => cls.pkg === name) &&
        !jdkClass(name + '.Object') &&
        ![
          'java.lang',
          'java.util',
          'java.util.function',
          'java.util.stream',
          'java.io',
          'java.math',
          'java.time',
          'java.text',
          'java.util.concurrent',
          'java.util.regex',
        ].includes(name),
    );
  }

  /** IntelliJ's type text: qualified names, type arguments without spaces. */
  describe(type: JType, offset: number): string {
    if (isPrimitive(type)) return type.name + '[]'.repeat(type.dims);
    if (type.wildcard)
      return type.wildcard === 'any'
        ? '?'
        : `? ${type.wildcard} ${type.bound ? this.describe(type.bound, offset) : 'java.lang.Object'}`;
    const info = this.universe.resolve(type.name, offset);
    const name = info ? info.qualified : type.name;
    const args = type.args.length
      ? type.args
      : info?.typeParams.length
        ? info.typeParams.map(() => simpleType('Object'))
        : [];
    const text = args.length
      ? `${name}<${args.map((arg) => this.describe(arg, offset)).join(',')}>`
      : name;
    return text + '[]'.repeat(type.dims);
  }

  /** Assignment conversion (JLS 5.2) on what the editor can tell; undefined when unsure. */
  assignable(
    value: JType,
    target: JType,
    offset: number,
    literal: boolean,
    loose = false,
  ): boolean | undefined {
    if (value.name === '?' || target.name === '?' || target.name === 'var')
      return undefined;
    if (value.unsure || target.unsure) return undefined;
    const typeVars = typeParamsAt(this.model, offset);
    if (typeVars.includes(value.name) || typeVars.includes(target.name))
      return undefined;
    // void is no value at all.
    if (value.name === 'void' && value.dims === 0) return false;
    if (isPrimitive(target)) {
      if (target.name === 'void') return undefined;
      if (value.dims > 0) return false;
      const from = isPrimitive(value)
        ? value.name
        : value.dims === 0
          ? unboxed[simpleName(value.name)]
          : undefined;
      if (!from)
        return this.universe.resolve(value.name, offset) || isPrimitive(value)
          ? false
          : undefined;
      if (widens(from, target.name)) return true;
      // Constants (of type int, short, char or byte) fit byte, short and char.
      return literal &&
        ['int', 'short', 'char', 'byte'].includes(from) &&
        ['byte', 'short', 'char'].includes(target.name)
        ? true
        : false;
    }
    if (target.dims > 0 || value.dims > 0) {
      if (target.dims === 0)
        return [
          'Object',
          'Cloneable',
          'Serializable',
          'java.io.Serializable',
        ].includes(target.name);
      if (value.dims !== target.dims) {
        if (
          value.dims > target.dims &&
          ['Object', 'Cloneable', 'Serializable'].includes(target.name)
        )
          return true;
        return false;
      }
      if (
        isPrimitive({ ...value, dims: 0 }) ||
        isPrimitive({ ...target, dims: 0 })
      )
        return value.name === target.name;
      return this.assignable(
        { ...value, dims: 0 },
        { ...target, dims: 0 },
        offset,
        false,
        loose,
      );
    }
    let reference = value;
    if (isPrimitive(value)) {
      const box = boxed(value);
      if (
        literal &&
        value.name === 'int' &&
        ['Byte', 'Short', 'Character'].includes(simpleName(target.name))
      )
        return true;
      reference = box;
    }
    if (simpleName(target.name) === 'Object') return true;
    const targetInfo = this.universe.resolve(target.name, offset);
    const valueInfo = this.universe.resolve(reference.name, offset);
    if (!targetInfo || !valueInfo) return undefined;
    if (targetInfo.qualified === valueInfo.qualified)
      return this.argumentsFit(reference, target, offset, loose);
    const ancestor = this.universe.asSuper(reference, targetInfo.name, offset);
    return ancestor
      ? this.argumentsFit(ancestor, target, offset, loose)
      : false;
  }

  /**
   * List<Integer> is no List<String>; raw types, wildcards, unknowns and diamonds fit. A generic
   * method's own result (loose) takes its types from where it goes, as long as its values fit:
   * List.of(new Circle(1)) is a List<Shape> there.
   */
  argumentsFit(
    value: JType,
    target: JType,
    offset: number,
    loose = false,
  ): boolean | undefined {
    if (!value.args.length || !target.args.length) return true;
    if (value.args.length !== target.args.length) return true;
    const typeVars = typeParamsAt(this.model, offset);
    for (let i = 0; i < value.args.length; i++) {
      const a = value.args[i]!;
      const b = target.args[i]!;
      if (a.wildcard || b.wildcard || a.unsure || b.unsure) continue;
      if (
        [a.name, b.name].some(
          (n) => n === '?' || typeVars.includes(n) || /^[A-Z][0-9]?$/.test(n),
        )
      )
        continue;
      if (!isPrimitive(a) && !this.universe.resolve(a.name, offset)) continue;
      if (!isPrimitive(b) && !this.universe.resolve(b.name, offset)) continue;
      if (loose) {
        if (this.assignable(a, b, offset, false, true) === false) return false;
        continue;
      }
      if (simpleName(a.name) !== simpleName(b.name) || a.dims !== b.dims)
        return false;
      if (this.argumentsFit(a, b, offset) === false) return false;
    }
    return true;
  }

  /** The range IntelliJ underlines for a mismatched value: the class of a "new", else all of it. */
  valueRange([from, to]: [number, number]): [number, number] {
    const tokens = this.tokens;
    if (tokens[from]?.text === 'new' && tokens[from + 1]?.kind === 'ident') {
      let end = from + 2;
      while (tokens[end]?.text === '.' && tokens[end + 1]?.kind === 'ident')
        end += 2;
      if (tokens[end]?.text === '<') {
        let depth = 0;
        for (; end < to; end++) {
          if (tokens[end]!.text === '<') depth++;
          else if (tokens[end]!.text === '>' && --depth === 0) {
            end++;
            break;
          }
        }
      }
      return [tokens[from + 1]!.start, tokens[end - 1]!.end];
    }
    return [tokens[from]!.start, tokens[to - 1]!.end];
  }

  checkValue(target: JType, [from, to]: [number, number], statement = false) {
    if (from >= to) return;
    const tokens = this.tokens;
    const offset = tokens[from]!.start;
    if (tokens[from]!.text === '{' || tokens[from]!.text === 'null') return;
    // A conditional: each branch on its own (int a = c ? 1 : "x" marks "x").
    const branches = this.conditionalBranches(from, to);
    if (branches) {
      for (const branch of branches) this.checkValue(target, branch);
      return;
    }
    // Lambdas, method references, switch expressions: out of scope.
    for (let j = from; j < to; j++)
      if (['->', '::', '?', 'switch'].includes(tokens[j]!.text)) return;
    if (this.operatorErrors.some(([a, b]) => a >= from && b <= to)) return;
    const value = expressionType(this.ctx(offset), from, to);
    if (!value || value.name === 'null') return;
    if (value.name === 'void' && value.dims === 0) {
      const name = this.calledName(from, to);
      if (name !== undefined && target.name !== 'void')
        this.add(
          tokens[name]!.start,
          tokens[name]!.end,
          `Incompatible types. Found: 'void', required: '${this.describe(target, offset)}'`,
        );
      return;
    }
    // A constant expression of literals ("'a' + 1") may be narrowed to byte, short or char.
    const literal = tokens.slice(from, to).every(
      (token) =>
        (token.kind === 'ident' && this.constants.has(token.text)) ||
        (token.kind === 'number' &&
          !(/^0[xX]/.test(token.text) ? /[.pPlL]/ : /[.eEfFdDlL]/).test(
            token.text,
          )) ||
        token.kind === 'char' ||
        // (char) ('a' + 1)
        ['int', 'char', 'short', 'byte'].includes(token.text) ||
        ['+', '-', '*', '/', '%', '(', ')', '~', '&', '|', '^', '<<'].includes(
          token.text,
        ),
    );
    const ok = this.assignable(
      value,
      target,
      offset,
      literal,
      this.ofGenericMethod(from, to),
    );
    if (ok !== false) return;
    let [a, valueEnd] = this.valueRange([from, to]);
    // A call (or a chain of calls) is marked at its last method's name.
    const lastCall =
      tokens[to - 1]?.text === ')' && tokens[from]!.text !== 'new'
        ? this.calledName(from, to)
        : undefined;
    if (lastCall !== undefined) {
      a = tokens[lastCall]!.start;
      valueEnd = tokens[lastCall]!.end;
    }
    // A value ending in a literal takes the ";" with it, as IntelliJ marks it.
    const literalEnd = ['number', 'string', 'char'].includes(
      tokens[to - 1]!.kind,
    );
    const b =
      statement &&
      literalEnd &&
      lastCall === undefined &&
      tokens[from]!.text !== 'new' &&
      tokens[to]?.text === ';'
        ? tokens[to]!.end
        : valueEnd;
    this.add(
      a,
      b,
      `Incompatible types. Found: '${this.describe(value, offset)}', required: '${this.describe(target, offset)}'`,
    );
  }

  /** The method name of the call that ends the expression from..to (a.b().c() → c). */
  calledName(from: number, to: number): number | undefined {
    const tokens = this.tokens;
    let depth = 0;
    for (let j = to - 1; j >= from; j--) {
      const text = tokens[j]!.text;
      if (text === ')') depth++;
      else if (text === '(') {
        if (--depth === 0)
          return tokens[j - 1]?.kind === 'ident' && j - 1 >= from
            ? j - 1
            : undefined;
      }
    }
    return undefined;
  }

  /** Is the value the result of a generic method: List.of(…), Collections.emptyList()? */
  ofGenericMethod(from: number, to: number) {
    if (this.tokens[to - 1]?.text !== ')' || this.tokens[from]!.text === 'new')
      return false;
    const name = this.calledName(from, to);
    return (
      name !== undefined &&
      !!resolveCall(this.ctx(this.tokens[from]!.start), name)?.method.typeParams
        .length
    );
  }

  /** The token ranges of a top-level conditional's two branches, or undefined. */
  conditionalBranches(from: number, to: number) {
    const tokens = this.tokens;
    let depth = 0;
    let question = -1;
    let nested = 0;
    for (let j = from; j < to; j++) {
      const text = tokens[j]!.text;
      if (text === '(' || text === '[' || text === '{') depth++;
      else if (text === ')' || text === ']' || text === '}') depth--;
      // (a, b) -> a < b ? 1 : -1: the lambda's own.
      else if (depth === 0 && text === '->' && question < 0) return undefined;
      else if (depth === 0 && text === '?') {
        if (question < 0) question = j;
        else nested++;
      } else if (depth === 0 && text === ':' && question >= 0) {
        if (nested > 0) {
          nested--;
          continue;
        }
        return [
          [question + 1, j],
          [j + 1, to],
        ] as [number, number][];
      }
    }
    return undefined;
  }

  /** The parser found syntax errors (some checks are not trusted then). */
  parseErrors = false;
  /** Names of final variables with a value: used in a constant expression they are constants. */
  constants = new Set<string>();

  /** Ranges already reported as a bad operator, so no type error repeats them. */
  operatorErrors: [number, number][] = [];

  /**
   * Arithmetic or comparison on values that do not take it: "text - 1", "s > t" ("Operator
   * '-' cannot be applied to 'java.lang.String', 'int'").
   */
  checkOperators() {
    const tokens = this.tokens;
    const arithmetic = new Set(['-', '*', '/', '%']);
    const relational = new Set(['<', '>', '<=', '>=']);
    const numeric = new Set([
      'byte',
      'short',
      'char',
      'int',
      'long',
      'float',
      'double',
    ]);
    for (let i = 1; i < tokens.length - 1; i++) {
      const op = tokens[i]!.text;
      if (!arithmetic.has(op) && !relational.has(op)) continue;
      const before = tokens[i - 1]!;
      if (!(
        before.kind === 'ident' ||
        before.kind === 'number' ||
        before.kind === 'string' ||
        before.kind === 'char' ||
        before.text === ')' ||
        before.text === ']'
      ))
        continue;
      const offset = tokens[i]!.start;
      if (!methodAt(this.model, offset)) continue;
      const left = chainStart(tokens, i);
      if (left >= i) continue;
      // The right operand: a literal or a name chain.
      let right = i + 1;
      if (['number', 'string', 'char'].includes(tokens[right]!.kind)) right++;
      else {
        while (tokens[right]?.kind === 'ident') {
          right++;
          if (tokens[right]?.text === '(') right = callClose(tokens, right) + 1;
          if (
            tokens[right]?.text === '.' &&
            tokens[right + 1]?.kind === 'ident'
          )
            right++;
          else break;
        }
      }
      if (right === i + 1) continue;
      // Not part of a longer expression on either side (a - b * c is left alone).
      const after = tokens[right]?.text;
      if (after && ![';', ')', ',', '&&', '||', '?', ':', ']'].includes(after))
        continue;
      const lead = tokens[left - 1]?.text;
      if (
        lead &&
        ![
          '=',
          '(',
          ',',
          'return',
          '&&',
          '||',
          '!',
          '?',
          ':',
          '{',
          ';',
        ].includes(lead)
      )
        continue;
      const ctx = this.ctx(offset);
      const a = expressionType(ctx, left, i);
      const b = expressionType(ctx, i + 1, right);
      if (!a || !b || a.name === '?' || b.name === '?') continue;
      const isNumber = (type: JType) =>
        type.dims === 0 &&
        (numeric.has(type.name) ||
          [
            'Byte',
            'Short',
            'Character',
            'Integer',
            'Long',
            'Float',
            'Double',
          ].includes(simpleName(type.name)));
      if (isNumber(a) && isNumber(b)) continue;
      if (!isPrimitive(a) && !this.universe.resolve(a.name, offset)) continue;
      if (!isPrimitive(b) && !this.universe.resolve(b.name, offset)) continue;
      const range: [number, number] = [left, right];
      this.operatorErrors.push(range);
      this.add(
        tokens[left]!.start,
        tokens[right - 1]!.end,
        `Operator '${op}' cannot be applied to '${this.describe(a, offset)}', '${this.describe(b, offset)}'`,
      );
    }
  }

  run(): JavaDiagnostic[] {
    const parsed = parseJava(this.source);
    this.parseErrors = parsed.diagnostics.length > 0;
    for (const { name, init, final } of parsed.declarations)
      if (final && init) this.constants.add(parsed.tokens[name]!.text);
    // After an unclosed literal the parser's complaints at its end are noise.
    const unclosed = this.model.allTokens.filter(
      (t) =>
        (t.kind === 'string' &&
          !t.text.startsWith('"""') &&
          !isClosed(t.text)) ||
        (t.kind === 'char' && (t.text.length < 3 || !isClosed(t.text))),
    );
    for (const d of parsed.diagnostics) {
      if (unclosed.some((t) => d.from === t.end)) continue;
      this.add(d.from, d.to, d.message);
    }
    const tokens = this.tokens;
    if (parsed.tokens.length !== tokens.length) return this.out;
    const unknownWildcard = this.hasUnknownWildcard();

    // Missing imports and unknown types: "Cannot resolve symbol".
    for (const missing of missingImports(this.source, this.project)) {
      this.add(
        missing.start,
        missing.end,
        `Cannot resolve symbol '${missing.name}'`,
        'unresolved',
      );
    }
    if (!unknownWildcard) {
      for (const index of parsed.types) {
        const token = tokens[index]!;
        if (tokens[index + 1]?.text === '.' && /^[a-z]/.test(token.text))
          continue;
        if (tokens[index - 1]?.text === '.') continue;
        if (token.text === 'var' || this.typeKnown(token.text, token.start))
          continue;
        if (
          this.model.imports.some(
            ({ name, isWildcard }) =>
              !isWildcard && simpleName(name) === token.text,
          )
        )
          continue;
        this.add(
          token.start,
          token.end,
          `Cannot resolve symbol '${token.text}'`,
          'unresolved',
        );
      }
    }

    this.checkOperators();
    this.checkConditions(parsed.conditions);
    for (const index of parsed.repeated) {
      const { start, end, text } = tokens[index]!;
      this.add(start, end, `Repeated modifier '${text}'`);
    }
    this.checkIndexes(parsed.indexes);
    this.checkFinalAssignments(parsed.assignments);
    this.checkLiterals();
    this.checkDuplicateMembers();
    this.checkStaticThis();
    this.checkImportsAndAnnotations();
    this.checkVar();
    this.checkMisc();
    this.checkOverrides();
    this.checkSwitchLabels();
    this.checkPrimitiveTypeArguments();
    this.checkAbstractCreation();
    this.checkUnimplemented();
    this.checkReferences();
    // Declarations, assignments and returns: incompatible types.
    for (const declaration of parsed.declarations) {
      if (!declaration.init) continue;
      const type = readType(tokens, declaration.typeStart);
      if (!type || type.type.name === 'var') continue;
      const target = { ...type.type, dims: type.type.dims + declaration.dims };
      this.checkValue(target, declaration.init, true);
    }
    for (const assignment of parsed.assignments) {
      if (assignment.operator !== '=') continue;
      const [from, to] = assignment.target;
      const offset = tokens[from]!.start;
      const target = inferChain(this.ctx(offset), from, to);
      if (target?.kind === 'value')
        this.checkValue(target.type, assignment.value, true);
    }
    for (const statement of parsed.returns) {
      const offset = tokens[statement.keyword]!.start;
      if (this.inLambda(offset)) continue;
      const method = methodAt(this.model, offset);
      if (!method) continue;
      const isVoid =
        method.isConstructor ||
        (method.returnType.name === 'void' && method.returnType.dims === 0);
      if (statement.value) {
        if (isVoid) {
          const [, b] = statement.value;
          const end =
            tokens[b]?.text === ';' ? tokens[b]!.end : tokens[b - 1]!.end;
          this.add(
            tokens[statement.keyword]!.start,
            end,
            method.isConstructor
              ? 'Cannot return a value from a constructor'
              : 'Cannot return a value from a method with void result type',
          );
        } else {
          this.checkValue(method.returnType, statement.value);
        }
      } else if (!isVoid) {
        const token = tokens[statement.keyword]!;
        this.add(token.start, token.end + 1, 'Missing return value');
      }
    }

    // Unresolved names and methods, static context.
    for (const index of parsed.names) this.checkName(index);
    for (const index of parsed.calls) this.checkCall(index);
    this.checkExceptions();
    this.checkQualified();

    for (const index of parsed.strayJumps) {
      const token = tokens[index]!;
      const end =
        tokens[index + 1]?.text === ';' ? tokens[index + 1]!.end : token.end;
      this.add(
        token.start,
        end,
        token.text === 'break'
          ? "'break' outside of switch or loop"
          : "'continue' outside of loop",
      );
    }
    this.checkLocals(parsed.declarations);
    this.checkUninitialized(parsed.declarations);
    // IntelliJ checks the flow (unreachable code, a missing return) only in a method whose
    // body has no other error.
    const flowErrors = this.out.slice();
    for (const index of parsed.unreachable) {
      const token = tokens[index]!;
      let end = index;
      while (
        tokens[end + 1] &&
        tokens[end]!.text !== ';' &&
        tokens[end]!.text !== '}'
      )
        end++;
      const method = methodAt(this.model, token.start);
      if (
        method &&
        flowErrors.some(
          ({ from, to }) => from >= method.bodyStart && to <= method.bodyEnd,
        )
      )
        continue;
      this.add(token.start, tokens[end]!.end, 'Unreachable statement');
    }
    this.checkMissingReturns();
    return this.out.sort((a, b) => a.from - b.from);
  }

  /** A local read before any assignment in the code before it. */
  checkUninitialized(
    declarations: ReturnType<typeof parseJava>['declarations'],
  ) {
    const tokens = this.tokens;
    for (const declaration of declarations) {
      if (declaration.init || declaration.field) continue;
      const name = tokens[declaration.name]!;
      const local = this.model.locals.find(
        ({ nameStart }) => nameStart === name.start,
      );
      if (!local || local.kind !== 'local') continue;
      for (
        let j = declaration.name + 1;
        j < tokens.length && tokens[j]!.start <= local.to;
        j++
      ) {
        const token = tokens[j]!;
        if (token.text !== name.text || tokens[j - 1]?.text === '.') continue;
        const next = tokens[j + 1]?.text;
        // Being assigned is no read: look on for the first read (n += 1 is one).
        if (next === '=' && tokens[j + 2]?.text !== '=') continue;
        // Assigned before on every path? Statements of the declaring block are followed;
        // inside them an if needs both branches, a loop's body does not count.
        const declEnd = tokens.findIndex(
          (t, k) => k > declaration.name && t.text === ';',
        );
        const body = this.bodyOfUpdate(j);
        const assignedBefore =
          body >= 0
            ? // for (…; …; p = q): what the body has assigned.
              this.assigns(declEnd + 1, j, name.text) ||
              this.statementAssigns(
                body,
                this.statementFlow(body, tokens.length)[0],
                name.text,
              )
            : // for (Node p = head, q; …) { q = …: what stands before it in the loop.
              this.headerOf(declaration.name) >= 0
              ? this.assigns(declEnd + 1, j, name.text)
              : this.assignedOnAllPaths(declEnd + 1, j, name.text);
        if (!assignedBefore)
          this.add(
            token.start,
            token.end,
            `Variable '${name.text}' might not have been initialized`,
          );
        break;
      }
    }
  }

  /** Whether name is given a value anywhere among the tokens from..to. */
  assigns(from: number, to: number, name: string) {
    const tokens = this.tokens;
    for (let j = from; j < to; j++)
      if (
        tokens[j]!.text === name &&
        tokens[j - 1]?.text !== '.' &&
        tokens[j + 1]?.text === '='
      )
        return true;
    return false;
  }

  /** The "(" of the for whose header the token at index stands in, or -1. */
  headerOf(index: number) {
    const tokens = this.tokens;
    let depth = 0;
    for (let j = index - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === ')' || text === ']') depth++;
      else if (text === '{' || text === '}') return -1;
      else if (text === '(' || text === '[') {
        if (depth-- > 0) continue;
        depth = 0;
        if (tokens[j - 1]?.text === 'for') return j;
      }
    }
    return -1;
  }

  /** The body of the for whose last part (i = next) the token at index stands in, or -1. */
  bodyOfUpdate(index: number) {
    const open = this.headerOf(index);
    if (open < 0) return -1;
    const parts = this.tokens
      .slice(open, index)
      .filter(({ text }) => text === ';').length;
    return parts === 2 ? this.headerEnd(open) + 1 : -1;
  }

  /** The ")" of a header, a for's too (callClose stops at the first ";"). */
  headerEnd(open: number) {
    let depth = 0;
    for (let j = open; j < this.tokens.length; j++) {
      const text = this.tokens[j]!.text;
      if (text === '(') depth++;
      else if (text === ')' && --depth === 0) return j;
    }
    return this.tokens.length - 1;
  }

  /**
   * Whether a condition gives name a value when it is true and when it is false (JLS 16.1):
   * after "s == null || (n = s.length()) == 0" n has one only when that is false.
   */
  assignedWhen(from: number, to: number, name: string): [boolean, boolean] {
    const tokens = this.tokens;
    while (tokens[from]?.text === '(' && callClose(tokens, from) === to - 1) {
      from++;
      to--;
    }
    const parts: number[] = [];
    let or = false;
    let depth = 0;
    for (let j = from; j < to; j++) {
      const text = tokens[j]!.text;
      if (text === '(' || text === '[' || text === '{') depth++;
      else if (text === ')' || text === ']' || text === '}') depth--;
      else if (depth === 0 && (text === '?' || text === '->')) {
        // Not followed further; a value given anywhere in it counts.
        const anywhere = this.assigns(from, to, name);
        return [anywhere, anywhere];
      } else if (depth === 0 && text === '||') {
        if (!or) parts.length = 0;
        or = true;
        parts.push(j);
      } else if (depth === 0 && text === '&&' && !or) parts.push(j);
    }
    if (parts.length) {
      let result: [boolean, boolean] | undefined;
      let start = from;
      for (const end of [...parts, to]) {
        const [yes, no] = this.assignedWhen(start, end, name);
        if (!result) result = [yes, no];
        else if (or)
          result = [result[0] && (result[1] || yes), result[1] || no];
        else result = [result[0] || yes, result[1] && (result[0] || no)];
        start = end + 1;
      }
      return result!;
    }
    if (tokens[from]?.text === '!') {
      const [yes, no] = this.assignedWhen(from + 1, to, name);
      return [no, yes];
    }
    if (to - from === 1 && tokens[from]!.text === 'true') return [false, true];
    if (to - from === 1 && tokens[from]!.text === 'false') return [true, false];
    const given = this.assigns(from, to, name);
    return [given, given];
  }

  /**
   * Whether the statements from index from up to the use at index use assign name on every
   * path. When the use sits inside a compound statement, any assignment before it counts.
   */
  assignedOnAllPaths(from: number, use: number, name: string): boolean {
    const tokens = this.tokens;
    const anyBefore = () => this.assigns(from, use, name);
    let i = from;
    let guard = 0;
    while (i < use && guard++ < 500) {
      const [next] = this.statementFlow(i, tokens.length);
      if (next <= i) return anyBefore();
      if (next > use) {
        // The use is in this statement: a simple one counts only what it assigns before the
        // use; inside an if, a loop… any assignment before it counts (no deeper analysis).
        const compound = [
          '{',
          'if',
          'for',
          'while',
          'do',
          'switch',
          'try',
          'synchronized',
        ].includes(tokens[i]!.text);
        return compound ? anyBefore() : this.assigns(i, use, name);
      }
      if (this.statementAssigns(i, next, name)) return true;
      // A statement that cannot complete leaves no path to the use.
      if (this.leaves(i)) return true;
      i = next;
    }
    return false;
  }

  /** return, throw, break, continue: nothing after them is reached from there. */
  leaves(i: number) {
    return ['return', 'throw', 'break', 'continue'].includes(
      this.tokens[i]!.text,
    );
  }

  /** Whether the statement at i..end assigns name on every path through it. */
  statementAssigns(i: number, end: number, name: string): boolean {
    const tokens = this.tokens;
    const text = tokens[i]!.text;
    if (text === '{') {
      const close = this.closeOf(i);
      let j = i + 1;
      let guard = 0;
      while (j < close && guard++ < 500) {
        const [next] = this.statementFlow(j, close);
        if (next <= j) return false;
        if (this.statementAssigns(j, next, name)) return true;
        if (this.leaves(j)) return true;
        j = next;
      }
      return false;
    }
    if (text === 'if') {
      const headerEnd = this.headerEnd(i + 1);
      const [yes, no] = this.assignedWhen(i + 2, headerEnd, name);
      const [afterThen] = this.statementFlow(headerEnd + 1, end);
      if (
        !yes &&
        !this.statementAssigns(headerEnd + 1, afterThen, name) &&
        !this.leaves(headerEnd + 1)
      )
        return false;
      if (no) return true;
      if (tokens[afterThen]?.text !== 'else') return false;
      const elseStart = afterThen + 1;
      return (
        this.statementAssigns(elseStart, end, name) || this.leaves(elseStart)
      );
    }
    const anywhere = () => this.assigns(i, end, name);
    if (text === 'try') {
      // try { … } catch (…) { … } finally { … }: the try block and every catch, or finally.
      let j = i + 1;
      if (tokens[j]?.text === '(') j = callClose(tokens, j) + 1;
      if (tokens[j]?.text !== '{') return anywhere();
      const blocks: [boolean, string][] = [];
      let close = this.closeOf(j);
      blocks.push([this.statementAssigns(j, close + 1, name), 'try']);
      j = close + 1;
      while (tokens[j]?.text === 'catch' || tokens[j]?.text === 'finally') {
        const kind = tokens[j]!.text;
        j++;
        if (kind === 'catch' && tokens[j]?.text === '(')
          j = callClose(tokens, j) + 1;
        if (tokens[j]?.text !== '{') return anywhere();
        close = this.closeOf(j);
        const assigns =
          this.statementAssigns(j, close + 1, name) ||
          this.blockEndsAbruptly(j, close);
        blocks.push([assigns, kind]);
        j = close + 1;
      }
      if (blocks.some(([assigns, kind]) => kind === 'finally' && assigns))
        return true;
      return blocks
        .filter(([, kind]) => kind !== 'finally')
        .every(([assigns]) => assigns);
    }
    // A loop with a condition may run zero times; while (true), do, switch and labels are
    // not analysed further (any assignment counts, so no false error).
    if (text === 'for' || text === 'while') {
      const close = this.headerEnd(i + 1);
      /** No condition, or "true": left only by a break, after what stands before that. */
      const forever = (from: number, to: number) =>
        from === to || (to - from === 1 && tokens[from]!.text === 'true');
      if (text === 'while')
        return forever(i + 2, close)
          ? anywhere()
          : this.assignedWhen(i + 2, close, name)[1];
      // for (start; condition; …): the start always runs, the loop ends when the condition fails.
      const [first, second] = tokens
        .slice(i, close)
        .flatMap(({ text: part }, k) => (part === ';' ? [i + k] : []));
      if (first === undefined || second === undefined) return false;
      if (forever(first + 1, second)) return anywhere();
      return (
        this.assigns(i + 2, first, name) ||
        this.assignedWhen(first + 1, second, name)[1]
      );
    }
    if (
      ['switch', 'do', 'synchronized'].includes(text) ||
      tokens[i + 1]?.text === ':'
    )
      return anywhere();
    // A simple statement.
    return anywhere();
  }

  /** A block whose last statement is return, throw, break or continue. */
  blockEndsAbruptly(open: number, close: number) {
    let j = open + 1;
    let last = -1;
    let guard = 0;
    while (j < close && guard++ < 500) {
      const [next] = this.statementFlow(j, close);
      if (next <= j) break;
      last = j;
      j = next;
    }
    return (
      last >= 0 &&
      ['return', 'throw', 'break', 'continue'].includes(this.tokens[last]!.text)
    );
  }

  /** Non-void methods whose body can end without a return (when that is certain). */
  checkMissingReturns() {
    const tokens = this.tokens;
    for (const cls of this.model.classes) {
      for (const method of cls.declaredMethods) {
        if (method.isConstructor || method.paramsOpen < 0) continue;
        if (method.returnType.name === 'void' && method.returnType.dims === 0)
          continue;
        const open = this.tokenAt(method.bodyStart);
        if (open < 0 || tokens[open]!.text !== '{') continue;
        const close = this.closeOf(open);
        if (tokens[close]?.text !== '}') continue;
        // After a syntax error inside the body the statements cannot be trusted.
        if (
          this.out.some(
            ({ from, to }) =>
              from >= tokens[open]!.start && to <= tokens[close]!.end,
          )
        )
          continue;
        const result = this.completes(open + 1, close);
        if (result === true)
          this.add(
            tokens[close]!.start,
            tokens[close]!.end,
            'Missing return statement',
          );
      }
    }
  }

  /** Whether statements in tokens from..to can complete normally: true, false or unknown. */
  completes(from: number, to: number): boolean | undefined {
    let i = from;
    let result: boolean | undefined = true;
    while (i < to) {
      const [next, completes] = this.statementFlow(i, to);
      if (completes === undefined) return undefined;
      result = completes;
      if (!completes) return false;
      if (next <= i) return undefined;
      i = next;
    }
    return result;
  }

  /** One statement starting at i: [index after it, can complete normally]. */
  statementFlow(i: number, to: number): [number, boolean | undefined] {
    const tokens = this.tokens;
    const text = tokens[i]!.text;
    const parenEnd = (open: number) => {
      let depth = 0;
      for (let j = open; j < to; j++) {
        if (tokens[j]!.text === '(') depth++;
        else if (tokens[j]!.text === ')' && --depth === 0) return j;
      }
      return to - 1;
    };
    const simpleEnd = () => {
      let depth = 0;
      for (let j = i; j < to; j++) {
        const t = tokens[j]!.text;
        if (t === '(' || t === '[' || t === '{') depth++;
        else if (t === ')' || t === ']' || t === '}') depth--;
        else if (t === ';' && depth === 0) return j + 1;
      }
      return to;
    };
    if (text === '{') {
      const close = this.closeOf(i);
      return [close + 1, this.completes(i + 1, close)];
    }
    if (text === 'return' || text === 'throw') return [simpleEnd(), false];
    if (text === 'if') {
      const headerEnd = parenEnd(i + 1);
      const [afterThen, thenCompletes] = this.statementFlow(headerEnd + 1, to);
      if (tokens[afterThen]?.text === 'else') {
        const [afterElse, elseCompletes] = this.statementFlow(
          afterThen + 1,
          to,
        );
        if (thenCompletes === undefined || elseCompletes === undefined)
          return [afterElse, undefined];
        return [afterElse, thenCompletes || elseCompletes];
      }
      return [afterThen, thenCompletes === undefined ? undefined : true];
    }
    if (text === 'while' || text === 'for') {
      const headerEnd = parenEnd(i + 1);
      const header = tokens
        .slice(i + 2, headerEnd)
        .map((t) => t.text)
        .join(' ');
      const [after] = this.statementFlow(headerEnd + 1, to);
      const body = tokens.slice(headerEnd + 1, after).map((t) => t.text);
      const infinite =
        text === 'while'
          ? header === 'true'
          : /^; ;?$|^;\s*(true)?\s*;/.test(header) ||
            header.split(';')[1]?.trim() === '' ||
            header.split(';')[1]?.trim() === 'true';
      // A "break" in it may leave this loop, or only one inside it: not told apart here.
      if (infinite) return [after, body.includes('break') ? undefined : false];
      return [after, true];
    }
    if (text === 'do') {
      const [afterBody] = this.statementFlow(i + 1, to);
      const headerEnd = parenEnd(afterBody + 1);
      return [headerEnd + 2, undefined];
    }
    if (text === 'try') {
      let j = i + 1;
      if (tokens[j]?.text === '(') j = parenEnd(j) + 1;
      const close = this.closeOf(j);
      let completes = this.completes(j + 1, close);
      j = close + 1;
      while (tokens[j]?.text === 'catch') {
        const headerEnd = parenEnd(j + 1);
        const catchClose = this.closeOf(headerEnd + 1);
        const catchCompletes = this.completes(headerEnd + 2, catchClose);
        if (completes === undefined || catchCompletes === undefined)
          completes = undefined;
        else completes = completes || catchCompletes;
        j = catchClose + 1;
      }
      if (tokens[j]?.text === 'finally') {
        const finallyClose = this.closeOf(j + 1);
        const finallyCompletes = this.completes(j + 2, finallyClose);
        if (finallyCompletes === false) completes = false;
        j = finallyClose + 1;
      }
      return [j, completes];
    }
    if (
      text === 'switch' ||
      text === 'synchronized' ||
      text === 'yield' ||
      text === 'break' ||
      text === 'continue'
    ) {
      if (text === 'switch' || text === 'synchronized') {
        const headerEnd = parenEnd(i + 1);
        const close = this.closeOf(headerEnd + 1);
        return [
          close + 1,
          text === 'synchronized'
            ? this.completes(headerEnd + 2, close)
            : undefined,
        ];
      }
      return [simpleEnd(), undefined];
    }
    if (tokens[i]!.kind === 'ident' && tokens[i + 1]?.text === ':')
      return [i + 2, undefined];
    // A class of the method's own, with what may stand before it (@SuppressWarnings("…") final).
    let kind = i;
    for (;;) {
      if (tokens[kind]?.text === '@' && tokens[kind + 1]?.kind === 'ident') {
        kind += 2;
        if (tokens[kind]?.text === '(') kind = callClose(tokens, kind) + 1;
      } else if (
        ['final', 'abstract', 'static'].includes(tokens[kind]?.text ?? '')
      )
        kind++;
      else break;
    }
    if (
      ['class', 'interface', 'enum'].includes(tokens[kind]?.text ?? '') ||
      (tokens[kind]?.text === 'record' &&
        tokens[kind + 1]?.kind === 'ident' &&
        ['(', '<'].includes(tokens[kind + 2]?.text ?? ''))
    ) {
      let j = kind;
      while (j < to && tokens[j]!.text !== '{') j++;
      return [this.closeOf(j) + 1, true];
    }
    return [simpleEnd(), true];
  }

  /** Locals defined twice in one scope, and final locals assigned again. */
  checkLocals(declarations: ReturnType<typeof parseJava>['declarations']) {
    // A pattern's variable is seen only where the pattern fits: its name may come again.
    const locals = this.model.locals.filter(
      ({ kind }) => kind !== 'lambda' && kind !== 'pattern',
    );
    for (const local of locals) {
      const clash = locals.find(
        (other) =>
          other !== local &&
          other.name === local.name &&
          other.nameStart < local.nameStart &&
          other.from <= local.nameStart &&
          local.nameStart <= other.to &&
          // A class inside the method has names of its own.
          classAt(this.model, other.nameStart) ===
            classAt(this.model, local.nameStart),
      );
      if (clash) {
        const method = methodAt(this.model, local.nameStart);
        const where = method
          ? `method '${method.name}(${method.params.map((p) => p.type.name).join(', ')})'`
          : 'the scope';
        this.add(
          local.nameStart,
          local.nameStart + local.name.length,
          `Variable '${local.name}' is already defined in the scope`,
        );
        void where;
      }
    }
    const tokens = this.tokens;
    for (const declaration of declarations) {
      if (!declaration.final || declaration.field) continue;
      const name = tokens[declaration.name]!;
      const local = this.model.locals.find(
        ({ nameStart }) => nameStart === name.start,
      );
      if (!local) continue;
      for (
        let j = declaration.name + 1;
        j < tokens.length && tokens[j]!.start <= local.to;
        j++
      ) {
        if (
          tokens[j]!.text === name.text &&
          tokens[j - 1]?.text !== '.' &&
          tokens[j + 1]?.text === '=' &&
          (declaration.init || j > declaration.name + 1)
        ) {
          if (!declaration.init) {
            // A blank final may be assigned once: on each path, so one branch says nothing of another.
            const at = j;
            const earlier = tokens
              .slice(declaration.name + 1, at)
              .some(
                (t, k) =>
                  t.text === name.text &&
                  tokens[declaration.name + 1 + k + 1]?.text === '=' &&
                  this.alwaysBefore(declaration.name + 1 + k, at),
              );
            if (!earlier) continue;
          }
          // Another variable of the name, in a class or a lambda inside.
          if (
            localsAt(this.model, tokens[j]!.end + 1).find(
              (other) => other.name === name.text,
            ) !== local
          )
            continue;
          this.add(
            tokens[j]!.start,
            tokens[j]!.end,
            `Cannot assign a value to final variable '${name.text}'`,
          );
        }
      }
    }
  }

  /** Is the statement at index a statement of a block that goes on to index b? */
  alwaysBefore(a: number, b: number) {
    const tokens = this.tokens;
    if (![';', '{', '}'].includes(tokens[a - 1]!.text)) return false;
    let depth = 0;
    for (let j = a - 1; j >= 0; j--) {
      const text = tokens[j]!.text;
      if (text === '}') depth++;
      else if (text === '{' && depth-- === 0) {
        if (this.closeOf(j) < b) return false;
        // A switch's branches exclude each other.
        if (tokens[j - 1]?.text !== ')') return true;
        let head = j - 1;
        for (let level = 0; head >= 0; head--) {
          if (tokens[head]!.text === ')') level++;
          else if (tokens[head]!.text === '(' && --level === 0) break;
        }
        return tokens[head - 1]?.text !== 'switch';
      }
    }
    return false;
  }

  private roots?: Set<string>;

  /** Whether a name can be the first part of a package: java, or one of the project's (pl). */
  isPackage(name: string) {
    this.roots ??= new Set(
      [
        this.model.packageName ?? '',
        ...this.model.imports.map(({ name: imported }) => imported),
        ...this.universe.ownClasses().map(({ pkg }) => pkg),
      ].map((full) => full.split('.')[0]!),
    );
    return (
      /^[a-z]/.test(name) && (packageRoots.has(name) || this.roots.has(name))
    );
  }

  checkName(index: number) {
    const tokens = this.tokens;
    const token = tokens[index]!;
    const name = token.text;
    const offset = token.start;
    const before = tokens[index - 1]?.text;
    const after = tokens[index + 1]?.text;
    if (before === '.' || before === '::' || before === '@') return;
    // case RED: enum constants of the switch's type.
    for (let j = index - 1; j >= 0 && j > index - 30; j--) {
      const text = tokens[j]!.text;
      if (text === 'case') return;
      if (
        text === 'when' ||
        text === ';' ||
        text === '{' ||
        text === '}' ||
        text === ':' ||
        text === '->'
      )
        break;
    }
    if (localsAt(this.model, offset).some((local) => local.name === name))
      return;
    const cls = classAt(this.model, offset);
    if (this.openClass(cls)) return;
    const method = methodAt(this.model, offset);
    let staticOnly = !!method?.isStatic;
    for (let current = cls; current; current = current.outer) {
      const self = simpleType(
        current.name,
        current.typeParams.map(({ name: param }) => simpleType(param)),
      );
      const field = this.universe
        .members(self, offset)
        .fields.find((candidate) => candidate.name === name);
      if (field) {
        if (staticOnly && !field.isStatic && current === cls) {
          this.add(
            token.start,
            token.end,
            `Non-static field '${name}' cannot be referenced from a static context`,
          );
        }
        return;
      }
      staticOnly = false;
    }
    if (this.staticImported(name)) return;
    // A class (Math.max, String::valueOf) or the first part of a package name.
    if (this.typeKnown(name, offset)) {
      // while (Scanner > 0): a class is no value.
      if (!['.', '::', '<', '['].includes(after ?? ''))
        this.add(token.start, token.end, 'Expression expected');
      return;
    }
    if (after === '.' && this.isPackage(name)) return;
    if (/^[A-Z]/.test(name) && this.hasUnknownWildcard()) return;
    this.add(
      token.start,
      token.end,
      `Cannot resolve symbol '${name}'`,
      'unresolved',
    );
  }

  staticImported(name: string) {
    for (const declaration of this.model.imports.filter(
      ({ isStatic }) => isStatic,
    )) {
      if (!declaration.isWildcard && simpleName(declaration.name) === name)
        return true;
      if (declaration.isWildcard) {
        const owner =
          this.universe.resolve(declaration.name) ?? jdkClass(declaration.name);
        if (!owner) return true;
        const members = this.universe.members(simpleType(owner.name));
        if (
          members.fields.some((f) => f.name === name) ||
          members.methods.some((m) => m.name === name)
        )
          return true;
      }
    }
    return false;
  }

  /** Calls of methods that throw checked exceptions nobody catches or declares. */
  checkExceptions() {
    const tokens = this.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]!;
      if (token.kind !== 'ident' || tokens[i + 1]?.text !== '(') continue;
      const offset = token.start;
      const method = methodAt(this.model, offset);
      if (tokens[i - 1]?.text === 'new' || this.declaresMethod(offset))
        continue;
      const lambda = this.lambdaAt(i, method);
      if (!method && !lambda) continue;
      const call = resolveCall(this.ctx(offset), i);
      const thrown = call?.method.throws;
      if (!thrown?.length) continue;
      const allowed = lambda
        ? this.thrownByTarget(lambda, i, call!.method.returnType)
        : [method!.throws ?? []];
      if (!allowed) continue;
      const close = callClose(tokens, i + 1);
      if (tokens[close]?.text !== ')') continue;
      // On a value of an unknown class, or with an unknown one passed where another method of
      // the name throws nothing, it is not known which method this is.
      if (tokens[i - 1]?.text === '.') {
        const owner = inferChain(
          this.ctx(offset),
          chainStart(tokens, i - 1),
          i - 1,
        );
        if (
          owner?.kind === 'value' &&
          !owner.type.dims &&
          !this.universe.resolve(owner.type.name, offset)
        )
          continue;
      }
      const args = splitArguments(tokens, i + 1, close);
      if (
        call!.candidates.some(
          (other) =>
            other.params.length === args.length && !other.throws?.length,
        ) &&
        args.some(([from, to]) => {
          const type = expressionType(this.ctx(offset), from, to);
          return !type || !!type.unsure;
        })
      )
        continue;
      for (const exception of thrown) {
        if (!this.isChecked(exception, offset)) continue;
        if (
          allowed.some((declared) =>
            this.handled(exception, i, declared, lambda?.arrow),
          )
        )
          continue;
        const info = this.universe.resolve(exception.name, offset);
        this.add(
          token.start,
          token.end,
          `Unhandled exception: ${info?.qualified ?? exception.name}`,
        );
      }
    }
  }

  private methodNames?: Set<number>;

  /** Whether the name at offset is that of a method being declared, not called. */
  declaresMethod(offset: number) {
    this.methodNames ??= new Set(
      this.model.classes.flatMap(({ declaredMethods }) =>
        declaredMethods.map(({ nameStart }) => nameStart),
      ),
    );
    return this.methodNames.has(offset);
  }

  /** The lambdas of the file by their tokens: found once, asked at every call. */
  private lambdas?: Lambda[];

  allLambdas(): Lambda[] {
    const tokens = this.tokens;
    return (this.lambdas ??= tokens.flatMap((token, arrow): Lambda[] => {
      if (token.text !== '->' || this.isCaseArrow(arrow)) return [];
      const start =
        tokens[arrow - 1]?.text === ')'
          ? openerOf(tokens, arrow - 1)
          : arrow - 1;
      if (tokens[arrow + 1]?.text === '{')
        return [{ start, arrow, end: this.closeOf(arrow + 1) }];
      let depth = 0;
      let end = arrow + 1;
      for (; end < tokens.length; end++) {
        const text = tokens[end]!.text;
        if (['(', '[', '{'].includes(text)) depth++;
        else if ([')', ']', '}'].includes(text) && --depth < 0) break;
        else if (depth === 0 && (text === ',' || text === ';')) break;
      }
      return [{ start, arrow, end }];
    }));
  }

  inLambda(offset: number) {
    return this.allLambdas().some(
      ({ arrow, end }) =>
        this.tokens[arrow]!.end <= offset &&
        offset <= (this.tokens[end]?.start ?? Infinity),
    );
  }

  /** The innermost lambda around the token, unless a method written inside it is nearer. */
  lambdaAt(index: number, method: MethodDecl | undefined): Lambda | undefined {
    const tokens = this.tokens;
    let found: Lambda | undefined;
    for (const lambda of this.allLambdas())
      if (lambda.arrow < index && index < lambda.end) found = lambda;
    return found && method && tokens[found.arrow]!.start < method.bodyStart
      ? undefined
      : found;
  }

  /**
   * What the functions the lambda may stand for allow it to throw (Callable: Exception, Runnable:
   * nothing), one list for each that fits; undefined when it is not known what it stands for.
   * The call at index is the whole lambda's result when nothing else is written after the arrow.
   */
  thrownByTarget(
    lambda: Lambda,
    index: number,
    result: JType,
  ): JType[][] | undefined {
    const tokens = this.tokens;
    const { start, arrow, end } = lambda;
    const offset = tokens[start]!.start;
    const ctx = this.ctx(offset);
    const before = tokens[start - 1]?.text;
    let types: JType[] = [];
    if (before === '(' || before === ',') {
      let open = start - 1;
      for (let depth = 0; open >= 0; open--) {
        const text = tokens[open]!.text;
        if ([')', ']', '}'].includes(text)) depth++;
        else if (['(', '[', '{'].includes(text) && --depth < 0) break;
      }
      if (tokens[open]?.text !== '(') return undefined;
      let name = open - 1;
      if (tokens[name]?.text === '>')
        name = expressionTypeArgsStart(tokens, name)! - 1;
      if (tokens[name]?.kind !== 'ident') return undefined;
      const args = splitArguments(tokens, open, callClose(tokens, open));
      const at = args.findIndex(([from]) => from === start);
      if (at < 0) return undefined;
      let first = name;
      while (
        tokens[first - 1]?.text === '.' &&
        tokens[first - 2]?.kind === 'ident'
      )
        first -= 2;
      let candidates: { params: Param[] }[] | undefined;
      if (tokens[first - 1]?.text === 'new') {
        const info = this.universe.resolve(
          tokens
            .slice(first, name + 1)
            .map(({ text }) => text)
            .join(''),
          offset,
        );
        candidates =
          info &&
          this.universe.constructors(info).map((params) => ({ params }));
      } else candidates = resolveCall(ctx, name)?.candidates;
      types = (candidates ?? []).flatMap(({ params }) => {
        const last = params.at(-1);
        if (last?.varargs && at >= params.length - 1)
          return [elementType(last.type)];
        return params.length === args.length ? [params[at]!.type] : [];
      });
    } else {
      const type = lambdaTarget(ctx, start);
      if (type) types = [type];
    }
    if (!types.length) return undefined;
    const taken =
      tokens[arrow - 1]!.text === ')'
        ? splitArguments(tokens, start, arrow - 1).length
        : 1;
    // Whether it gives a value: "return x;" in the braces, or the value of the expression.
    let gives: boolean | undefined;
    if (tokens[arrow + 1]?.text === '{') {
      const body = tokens.slice(arrow + 2, end);
      if (body.some((t, k) => t.text === 'return' && body[k + 1]?.text !== ';'))
        gives = true;
      else if (
        !body.some(({ text }) => ['throw', 'while', 'for'].includes(text))
      )
        gives = false;
    } else if (
      callClose(tokens, index + 1) === end - 1 &&
      chainStart(tokens, index + 1) === arrow + 1 &&
      result.name === 'void'
    )
      gives = false;
    const allowed: JType[][] = [];
    for (const type of types) {
      const info = this.universe.resolve(capture(type).name, offset);
      if (!info) return undefined;
      const method = this.universe.functionalMethod(capture(type), offset);
      if (!method) {
        if (info.kind === 'interface') return undefined;
        continue;
      }
      if (method.params.length !== taken) continue;
      if (gives === false && method.returnType.name !== 'void') continue;
      if (gives && method.returnType.name === 'void') continue;
      allowed.push(method.throws ?? []);
    }
    return allowed.length ? allowed : undefined;
  }

  /** Whether the arrow at index k ends a switch label (case 1 ->), not a lambda's parameters. */
  isCaseArrow(k: number): boolean {
    let depth = 0;
    for (let j = k - 1; j >= 0; j--) {
      const text = this.tokens[j]!.text;
      if (text === ')' || text === ']') depth++;
      else if (text === '(' || text === '[') {
        if (--depth < 0) return false;
      } else if (depth === 0 && (text === 'case' || text === 'default'))
        return true;
      else if (depth === 0 && [';', '{', '}', '=', '->', ','].includes(text))
        return text === ',' ? this.isCaseArrow(j) : false;
    }
    return false;
  }

  closeOf(open: number) {
    let depth = 0;
    for (let j = open; j < this.tokens.length; j++) {
      const text = this.tokens[j]!.text;
      if (text === '{') depth++;
      else if (text === '}' && --depth === 0) return j;
    }
    return this.tokens.length - 1;
  }

  isChecked(type: JType, offset: number) {
    const info = this.universe.resolve(type.name, offset);
    if (!info) return false;
    const self = simpleType(info.name);
    return (
      !!this.universe.asSuper(self, 'Exception', offset) &&
      !this.universe.asSuper(self, 'RuntimeException', offset)
    );
  }

  /** Caught by an enclosing try or declared by the method. */
  /** Declared, or caught around the call (in a lambda only by what is written inside it). */
  handled(exception: JType, callIndex: number, declared: JType[], floor = 0) {
    const tokens = this.tokens;
    const covers = (handler: JType) => {
      const info = this.universe.resolve(
        handler.name,
        tokens[callIndex]!.start,
      );
      if (!info) return true;
      return !!this.universe.asSuper(
        simpleType(exception.name),
        info.name,
        tokens[callIndex]!.start,
      );
    };
    if (declared.some(covers)) return true;
    // Enclosing try blocks: a { after try (or after its resources) that closes after the call.
    for (let j = callIndex; j >= floor; j--) {
      let end: number;
      if (tokens[j]!.text === '(' && tokens[j - 1]?.text === 'try') {
        // try (var in = Files.newBufferedReader(path)): the resources are covered as the block is.
        const close = callClose(tokens, j);
        if (close < callIndex) continue;
        end = this.closeOf(close + 1);
      } else if (tokens[j]!.text === '{') {
        end = this.closeOf(j);
        if (end < callIndex) continue;
      } else continue;
      let header = j - 1;
      if (tokens[j]!.text === '{' && tokens[header]?.text === ')') {
        let depth = 0;
        for (; header >= 0; header--) {
          if (tokens[header]!.text === ')') depth++;
          else if (tokens[header]!.text === '(' && --depth === 0) break;
        }
        header--;
      }
      if (tokens[header]?.text !== 'try') continue;
      let k = end + 1;
      while (tokens[k]?.text === 'catch') {
        let m = k + 2;
        if (tokens[m]?.text === 'final') m++;
        while (m < tokens.length && tokens[m]!.text !== ')') {
          const caught = readType(tokens, m);
          if (caught && covers(caught.type)) return true;
          m = caught ? caught.next : m + 1;
          if (tokens[m]?.text === '|') m++;
          else break;
        }
        while (k < tokens.length && tokens[k]!.text !== '{') k++;
        k = this.closeOf(k) + 1;
      }
    }
    return false;
  }

  checkCall(index: number) {
    const tokens = this.tokens;
    const token = tokens[index]!;
    const name = token.text;
    const offset = token.start;
    if (tokens[index - 1]?.text === '.' || tokens[index - 1]?.text === 'new')
      return;
    const cls = classAt(this.model, offset);
    if (!cls || this.openClass(cls)) return;
    const method = methodAt(this.model, offset);
    let staticOnly = !!method?.isStatic;
    const open = index + 1;
    const close = callClose(tokens, open);
    if (tokens[close]?.text !== ')') return;
    const args = splitArguments(tokens, open, close);
    for (
      let current: ClassDecl | undefined = cls;
      current;
      current = current.outer
    ) {
      const self = simpleType(
        current.name,
        current.typeParams.map(({ name: param }) => simpleType(param)),
      );
      const candidates = this.universe
        .members(self, offset)
        .methods.filter((candidate) => candidate.name === name);
      if (candidates.length) {
        const list = { start: tokens[open]!.start, end: tokens[close]!.end };
        this.checkArity(candidates, args.length, list, name, current);
        this.checkArgumentTypes(candidates, args, list, current, offset);
        const chosen =
          candidates.find(
            (candidate) => candidate.params.length === args.length,
          ) ?? candidates[0]!;
        if (
          staticOnly &&
          !chosen.isStatic &&
          current === cls &&
          candidates.every((candidate) => !candidate.isStatic)
        ) {
          const text = `${name}(${chosen.params.map((p) => p.type.name + '[]'.repeat(p.type.dims)).join(', ')})`;
          this.add(
            token.start,
            token.end,
            `Non-static method '${text}' cannot be referenced from a static context`,
          );
        }
        return;
      }
      staticOnly = false;
    }
    if (this.staticImported(name)) return;
    this.add(
      token.start,
      token.end,
      `Cannot resolve method '${name}' in '${simpleName(cls.name)}'`,
      'unresolved',
    );
  }

  /**
   * One method of the name and the right count, but an argument of the wrong type:
   * "'helper(int)' in 'Solution' cannot be applied to '(java.lang.String)'".
   */
  checkArgumentTypes(
    candidates: {
      params: { type: JType; varargs?: boolean }[];
      name: string;
      declaring?: ClassInfo;
    }[],
    args: [number, number][],
    list: { start: number; end: number },
    owner: ClassInfo,
    offset: number,
  ) {
    if (!candidates.length) return;
    // The arguments' types; lambdas, method references and the like are left alone.
    const types: JType[] = [];
    const generic: boolean[] = [];
    for (const [from, to] of args) {
      for (let j = from; j < to; j++)
        if (['->', '::', '?', 'switch'].includes(this.tokens[j]!.text)) return;
      const value = expressionType(
        this.ctx(this.tokens[from]!.start),
        from,
        to,
      );
      if (!value || value.name === '?') return;
      types.push(value);
      generic.push(this.ofGenericMethod(from, to));
    }
    const typeVars = typeParamsAt(this.model, offset);
    const unknown = (type: JType): boolean =>
      !!type.wildcard ||
      typeVars.includes(type.name) ||
      /^[A-Z][0-9]?$/.test(type.name) ||
      type.args.some(unknown);
    const fits = (method: (typeof candidates)[number]) => {
      const params = method.params;
      const varargs = !!params.at(-1)?.varargs;
      if (!varargs && params.length !== types.length) return false;
      if (varargs && types.length < params.length - 1) return false;
      return types.every((value, i) => {
        let type = params[Math.min(i, params.length - 1)]!.type;
        if (
          varargs &&
          i >= params.length - 1 &&
          !(types.length === params.length && value.dims === type.dims)
        )
          type = { ...type, dims: Math.max(0, type.dims - 1) };
        if (unknown(type)) return true;
        if (value.name === 'null') return !isPrimitive(type);
        return (
          this.assignable(value, type, offset, false, generic[i]) !== false
        );
      });
    };
    if (candidates.some(fits)) return;
    const sameArity = candidates.filter(
      ({ params }) => params.length === types.length && !params.at(-1)?.varargs,
    );
    if (!sameArity.length) return;
    if (sameArity.length === 1) {
      // One method of that arity: "'add(java.lang.Integer)' in 'java.util.List' cannot be…".
      const method = sameArity[0]!;
      const params = method.params
        .map(({ type }) => this.describe(type, offset))
        .join(', ');
      const found = types.map((type) => this.describe(type, offset)).join(', ');
      const declaring = method.declaring ?? owner;
      this.add(
        list.start,
        list.end,
        `'${method.name}(${params})' in '${declaring.qualified}' cannot be applied to '(${found})'`,
      );
      return;
    }
    // Several overloads and none fits: "Cannot resolve method 'max(String, int)'".
    this.add(
      list.start,
      list.end,
      `Cannot resolve method '${sameArity[0]!.name}(${types.map((type) => typeString(type)).join(', ')})'`,
    );
  }

  /** if (count): "Incompatible types. Found: 'int', required: 'boolean'". */
  checkConditions(conditions: [number, number][]) {
    for (const [from, to] of conditions) {
      const offset = this.tokens[from]!.start;
      const type = expressionType(this.ctx(offset), from, to);
      if (!type || type.name === '?' || type.name === 'null') continue;
      if (
        type.dims === 0 &&
        (type.name === 'boolean' || simpleName(type.name) === 'Boolean')
      )
        continue;
      if (!isPrimitive(type) && !this.universe.resolve(type.name, offset))
        continue;
      this.add(
        offset,
        this.tokens[to - 1]!.end,
        `Incompatible types. Found: '${this.describe(type, offset)}', required: 'boolean'`,
      );
    }
  }

  /** t[1.5]: an index and a length are of int. text[0]: only an array has brackets. */
  checkIndexes(indexes: [number, number][]) {
    for (const range of indexes) {
      this.checkValue(simpleType('int'), range);
      const open = range[0] - 1;
      const from = chainStart(this.tokens, open);
      if (from >= open || this.tokens[from]!.text === 'new') continue;
      const offset = this.tokens[from]!.start;
      const array = inferChain(this.ctx(offset), from, open);
      if (array?.kind !== 'value') continue;
      const { type } = array;
      if (
        type.dims > 0 ||
        type.unsure ||
        type.name === '?' ||
        type.name === 'null' ||
        (!isPrimitive(type) && !this.universe.resolve(type.name, offset))
      )
        continue;
      this.add(
        offset,
        this.tokens[open - 1]!.end,
        `Array type expected; found: '${this.describe(type, offset)}'`,
      );
    }
  }

  /** names = …, MAX = …, a final parameter or a record's component assigned. */
  checkFinalAssignments(
    assignments: ReturnType<typeof parseJava>['assignments'],
  ) {
    const tokens = this.tokens;
    for (const assignment of assignments) {
      const to = assignment.target[1];
      let from = assignment.target[0];
      if (tokens[from]?.text === 'this' && tokens[from + 1]?.text === '.')
        from += 2;
      if (to - from !== 1 || tokens[from]!.kind !== 'ident') continue;
      const name = tokens[from]!;
      const offset = name.start;
      const viaThis = from !== assignment.target[0];
      const local = viaThis
        ? undefined
        : localsAt(this.model, offset).find(({ name: n }) => n === name.text);
      if (local) {
        if (local.kind !== 'param') continue;
        // A final parameter: "final" before its type.
        let j = this.tokenAt(local.nameStart) - 1;
        let isFinal = false;
        // (A record's constructor without parameters written: nothing before it is about them.)
        for (
          ;
          j >= 0 && ![',', '(', ';', '{', '}'].includes(tokens[j]!.text);
          j--
        )
          if (tokens[j]!.text === 'final') isFinal = true;
        if (isFinal)
          this.add(
            name.start,
            name.end,
            `Cannot assign a value to final variable '${name.text}'`,
          );
        continue;
      }
      const cls = classAt(this.model, offset);
      const field = cls?.declaredFields.find(({ name: n }) => n === name.text);
      if (!cls || !field?.isFinal) continue;
      // A blank final field may be set in a constructor.
      const method = methodAt(this.model, offset);
      const blank = !this.hasInitializer(field.nameStart);
      if (blank && (!method || method.isConstructor)) continue;
      this.add(
        name.start,
        name.end,
        `Cannot assign a value to final variable '${name.text}'`,
      );
    }
  }

  /** Whether the field declared at nameStart has "= value". */
  hasInitializer(nameStart: number) {
    const index = this.tokenAt(nameStart);
    return this.tokens[index + 1]?.text === '=';
  }

  /** 'f()' is already defined in 'Solution'; a field declared twice. */
  checkDuplicateMembers() {
    const tokens = this.tokens;
    for (const cls of this.model.classes) {
      const written = cls.declaredMethods.filter(
        ({ paramsOpen }) => paramsOpen >= 0,
      );
      const signature = (method: (typeof written)[number]) =>
        `${method.isConstructor ? simpleName(cls.name) : method.name}(${method.params.map(({ type }) => typeString(type)).join(', ')})`;
      const signatures = written.map(signature);
      const times = new Map<string, number>();
      for (const text of signatures)
        times.set(text, (times.get(text) ?? 0) + 1);
      for (const [index, method] of written.entries()) {
        if (times.get(signatures[index]!)! < 2) continue;
        // From the return type to the ")" of the parameters: "void f()".
        const nameIndex = this.tokenAt(method.nameStart);
        let start = nameIndex;
        while (
          start > 0 &&
          (tokens[start - 1]!.kind === 'ident' ||
            [
              'void',
              'int',
              'long',
              'double',
              'boolean',
              'char',
              'byte',
              'short',
              'float',
              '<',
              '>',
              '[',
              ']',
              '.',
              ',',
              '?',
            ].includes(tokens[start - 1]!.text)) &&
          !['{', '}', ';'].includes(tokens[start - 1]!.text)
        )
          start--;
        const close = callClose(tokens, method.paramsOpen);
        if (tokens[close]?.text !== ')') continue;
        this.add(
          tokens[start]!.start,
          tokens[close]!.end,
          `'${signature(method)}' is already defined in '${simpleName(cls.name)}'`,
        );
      }
      const seen = new Set<string>();
      for (const field of cls.declaredFields) {
        if (cls.enumConstants.includes(field.name)) continue;
        if (seen.has(field.name))
          this.add(
            field.nameStart,
            field.nameStart + field.name.length,
            `Variable '${field.name}' is already defined in the scope`,
          );
        seen.add(field.name);
      }
    }
  }

  /** this or super in a static method: "'Solution.this' cannot be referenced…". */
  checkStaticThis() {
    for (const [index, token] of this.tokens.entries()) {
      if (token.text !== 'this' && token.text !== 'super') continue;
      // List<? super Integer>
      if (this.tokens[index - 1]?.text === '?') continue;
      const method = methodAt(this.model, token.start);
      if (!method?.isStatic || method.bodyStart > token.start) continue;
      const cls = classAt(this.model, token.start);
      if (!cls || simpleName(cls.name) !== simpleName(method.owner)) continue;
      this.add(
        token.start,
        token.end,
        `'${simpleName(cls.name)}.${token.text}' cannot be referenced from a static context`,
      );
    }
  }

  /** import java.util.Lisst; @Overide: names that do not exist. */
  checkImportsAndAnnotations() {
    const tokens = this.tokens;
    for (const imported of this.model.imports) {
      if (imported.isStatic || imported.isWildcard) continue;
      const parts = imported.name.split('.');
      if (parts[0] !== 'java' && parts[0] !== 'javax') continue;
      if (jdkClass(simpleName(imported.name))?.qualified === imported.name)
        continue;
      if (jdkNames.some(([q]) => q === imported.name)) continue;
      if (!this.knownPackage(imported.name)) continue;
      // The last name: a missing class, or a package written as a class.
      const last = [...tokens]
        .reverse()
        .find((t) => t.start < imported.end && t.text === parts.at(-1));
      if (last)
        this.add(
          last.start,
          last.end,
          `Cannot resolve symbol '${parts.at(-1)}'`,
          'unresolved',
        );
    }
    for (let i = 0; i < tokens.length - 1; i++) {
      if (tokens[i]!.text !== '@' || tokens[i + 1]!.kind !== 'ident') continue;
      if (tokens[i + 1]!.text === 'interface') continue;
      if (tokens[i + 2]?.text === '.') continue;
      const name = tokens[i + 1]!;
      if (this.typeKnown(name.text, name.start) || this.hasUnknownWildcard())
        continue;
      this.add(
        name.start,
        name.end,
        `Cannot resolve symbol '${name.text}'`,
        'unresolved',
      );
    }
  }

  /** @Override on a method no supertype declares: "Method does not override…". */
  checkOverrides() {
    const tokens = this.tokens;
    for (const cls of this.model.classes) {
      if (this.openClass(cls)) continue;
      const ancestors = [...cls.supertypes, simpleType('Object')].flatMap(
        (type) => this.universe.ancestors(type, cls.bodyStart),
      );
      if (
        cls.supertypes.some(
          (type) => !this.universe.resolve(type.name, cls.bodyStart),
        )
      )
        continue;
      if (ancestors.some(({ info }) => this.openInfo(info))) continue;
      for (const method of cls.declaredMethods) {
        if (method.paramsOpen < 0 || method.isConstructor) continue;
        // A record's own accessor written out may say it too (JLS 9.6.4.4).
        if (
          cls.kind === 'record' &&
          !method.params.length &&
          cls.components.some(({ name }) => name === method.name)
        )
          continue;
        const nameIndex = this.tokenAt(method.nameStart);
        // The annotation among the modifiers before the method.
        let at = -1;
        for (
          let j = nameIndex - 1;
          j >= 0 && !['{', '}', ';'].includes(tokens[j]!.text);
          j--
        )
          if (tokens[j]!.text === '@' && tokens[j + 1]?.text === 'Override')
            at = j;
        if (at < 0) continue;
        const overrides = ancestors.some(({ info }) =>
          info.methods.some(
            (m) =>
              m.name === method.name &&
              m.params.length === method.params.length &&
              !m.isStatic,
          ),
        );
        if (!overrides)
          this.add(
            tokens[at]!.start,
            tokens[at + 1]!.end,
            'Method does not override method from its superclass',
          );
      }
    }
  }

  /** case 1: … case 1: — "Duplicate label '1'" on both. */
  checkSwitchLabels() {
    const tokens = this.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i]!.text !== 'switch' || tokens[i + 1]?.text !== '(') continue;
      const close = callClose(tokens, i + 1);
      if (tokens[close + 1]?.text !== '{') continue;
      const end = this.closeOf(close + 1);
      const labels = new Map<string, number[]>();
      let depth = 0;
      for (let j = close + 2; j < end; j++) {
        const text = tokens[j]!.text;
        if (text === '{' || text === '(') depth++;
        else if (text === '}' || text === ')') depth--;
        else if (depth === 0 && text === 'case') {
          // Each constant by itself: 1, -1, "x", 'x', UP, Side.UP; a pattern (Circle c) is none.
          for (let k = j + 1; k < end; k++) {
            const first = k;
            while (k < end && ![',', ':', '->'].includes(tokens[k]!.text)) k++;
            const label = tokens
              .slice(first, k)
              .map((token) => token.text)
              .join(' ')
              .replace(/^(?:[\p{L}\p{N}_$]+ \. )+/u, '');
            if (
              tokens[first]?.kind === 'ident'
                ? /^[\p{L}\p{N}_$]+$/u.test(label)
                : k - first === 1 || (k - first === 2 && /^- \d/.test(label))
            )
              labels.set(label, [...(labels.get(label) ?? []), k - 1]);
            if (tokens[k]?.text !== ',') break;
          }
        }
      }
      for (const [label, indexes] of labels)
        if (indexes.length > 1)
          for (const k of indexes)
            this.add(
              tokens[k]!.start,
              tokens[k]!.end,
              `Duplicate label '${label}'`,
            );
    }
  }

  /** var without an initializer, with null, with an array initializer. */
  checkVar() {
    const tokens = this.tokens;
    for (let i = 0; i < tokens.length - 2; i++) {
      if (tokens[i]!.text !== 'var' || tokens[i + 1]!.kind !== 'ident')
        continue;
      if (!methodAt(this.model, tokens[i]!.start)) continue;
      const before = tokens[i - 1]?.text;
      if (before && !['{', '}', ';', '(', 'final'].includes(before)) continue;
      const after = tokens[i + 2]!.text;
      if (after === ';')
        this.add(
          tokens[i]!.start,
          tokens[i]!.end,
          "Cannot infer type: 'var' on variable without an initializer",
        );
      else if (
        after === '=' &&
        tokens[i + 3]?.text === 'null' &&
        tokens[i + 4]?.text === ';'
      )
        this.add(
          tokens[i]!.start,
          tokens[i]!.end,
          "Cannot infer type: variable initializer is 'null'",
        );
      else if (after === '=' && tokens[i + 3]?.text === '{') {
        const close = this.closeOf(i + 3);
        this.add(
          tokens[i + 3]!.start,
          tokens[close]!.end,
          'Array initializer is not allowed here',
        );
      }
    }
  }

  /** Smaller rules: new on an enum, return outside a method, ++ on a literal, ! on a number. */
  checkMisc() {
    const tokens = this.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]!;
      if (
        token.text === 'new' &&
        tokens[i + 1]?.kind === 'ident' &&
        tokens[i + 2]?.text === '('
      ) {
        const info = this.universe.resolve(tokens[i + 1]!.text, token.start);
        if (info?.kind === 'enum') {
          const close = callClose(tokens, i + 2);
          this.add(
            token.start,
            tokens[close]!.end,
            'Enum types cannot be instantiated',
          );
        }
      }
      if (token.text === 'return') {
        const cls = classAt(this.model, token.start);
        const method = methodAt(this.model, token.start);
        const inMethod =
          !!method &&
          method.bodyStart < token.start &&
          token.start < method.bodyEnd;
        if (
          cls &&
          !inMethod &&
          !this.inLambda(token.start) &&
          !this.parseErrors
        ) {
          let end = i;
          while (tokens[end] && tokens[end]!.text !== ';') end++;
          if (tokens[end])
            this.add(token.start, tokens[end]!.end, 'Return outside method');
        }
      }
      // 5++ / ++5: a value where a variable is needed.
      if (
        (token.text === '++' || token.text === '--') &&
        methodAt(this.model, token.start)
      ) {
        const prev = tokens[i - 1];
        const next = tokens[i + 1];
        if (
          prev &&
          ['number', 'string', 'char'].includes(prev.kind) &&
          !['.', '('].includes(tokens[i - 2]?.text ?? '')
        )
          this.add(prev.start, prev.end, 'Variable expected');
        else if (next && ['number', 'string', 'char'].includes(next.kind))
          this.add(next.start, next.end, 'Variable expected');
      }
      // !count: "Operator '!' cannot be applied to 'int'".
      if (
        token.text === '!' &&
        tokens[i + 1]?.kind === 'ident' &&
        methodAt(this.model, token.start)
      ) {
        let end = i + 2;
        while (tokens[end]?.text === '.' && tokens[end + 1]?.kind === 'ident')
          end += 2;
        if (tokens[end]?.text === '(') end = callClose(tokens, end) + 1;
        const type = expressionType(this.ctx(token.start), i + 1, end);
        if (
          type &&
          type.name !== '?' &&
          type.dims === 0 &&
          isPrimitive(type) &&
          type.name !== 'boolean'
        )
          this.add(
            token.start,
            tokens[end - 1]!.end,
            `Operator '!' cannot be applied to '${type.name}'`,
          );
      }
    }
  }

  /** Literals the compiler rejects: an unclosed string or char, '', 09, 3000000000. */
  checkLiterals() {
    for (const token of this.model.allTokens) {
      if (token.kind === 'string' && !token.text.startsWith('"""')) {
        if (!isClosed(token.text))
          this.add(
            token.start,
            token.end,
            'Line end not allowed in string literals',
          );
      } else if (token.kind === 'char') {
        if (token.text === "''")
          this.add(token.start, token.end, 'Empty character literal');
        else if (token.text.length < 3 || !isClosed(token.text))
          this.add(token.start, token.end, 'Unclosed character literal');
      } else if (token.kind === 'number') {
        const text = token.text.replace(/_/g, '');
        if (
          /[.eEfFdDxXbB]/.test(text.replace(/[lL]$/, '')) &&
          !/^0[xXbB]/.test(text)
        )
          continue;
        // 0x1.8p1: a double written in hex.
        if (/^0[xX].*[pP]/.test(text)) continue;
        const long = /[lL]$/.test(text);
        const digits = text.replace(/[lL]$/, '');
        let value: bigint | undefined;
        try {
          if (/^0[0-7]+$/.test(digits)) value = BigInt('0o' + digits.slice(1));
          else if (/^0[0-9]+$/.test(digits)) value = undefined;
          else value = BigInt(digits);
        } catch {
          value = undefined;
        }
        // A decimal literal may reach 2^31 (2^63 for long) only under a unary minus; a hex,
        // octal or binary one is a bit pattern and only has to fit in 32 (64) bits (JLS 3.10.1).
        const bits = /^0[xXbB0-7]/.test(digits);
        const max = bits
          ? (long ? 2n ** 64n : 2n ** 32n) - 1n
          : long
            ? 2n ** 63n
            : 2n ** 31n;
        if (value === undefined || value > max)
          this.add(token.start, token.end, 'Integer number too large');
      }
    }
  }

  /** List<int>: "Type argument cannot be of a primitive type". */
  checkPrimitiveTypeArguments() {
    const tokens = this.tokens;
    for (let i = 1; i < tokens.length - 1; i++) {
      const token = tokens[i]!;
      if (token.kind !== 'keyword' || !isPrimitive(simpleType(token.text)))
        continue;
      if (token.text === 'void') continue;
      const next = tokens[i + 1]!.text;
      if (!['>', ',', '>>', '>>>'].includes(next)) continue;
      // The "<" that opens the list, right after a type's name.
      let depth = 0;
      let open = -1;
      for (let j = i - 1; j >= 0; j--) {
        const text = tokens[j]!.text;
        if (text === '>') depth++;
        else if (text === '<') {
          if (depth-- === 0) {
            open = j;
            break;
          }
        } else if ([';', '{', '}', '(', ')', '='].includes(text)) break;
      }
      if (open < 1) continue;
      const owner = tokens[open - 1]!;
      if (owner.kind !== 'ident' || !/^[A-Z]/.test(owner.text)) continue;
      this.add(
        token.start,
        token.end,
        'Type argument cannot be of a primitive type',
      );
    }
  }

  /** new List<>(): "'List' is abstract; cannot be instantiated". */
  checkAbstractCreation() {
    const tokens = this.tokens;
    for (let i = 0; i < tokens.length - 1; i++) {
      if (tokens[i]!.text !== 'new' || tokens[i + 1]!.kind !== 'ident')
        continue;
      let j = i + 1;
      while (tokens[j + 1]?.text === '.' && tokens[j + 2]?.kind === 'ident')
        j += 2;
      // new Tree.Node(…): the Node of Tree, not any other.
      const name = tokens
        .slice(i + 1, j + 1)
        .map(({ text }) => text)
        .join('');
      let k = j + 1;
      if (tokens[k]?.text === '<') {
        let depth = 0;
        for (; k < tokens.length; k++) {
          const text = tokens[k]!.text;
          if (text === '<') depth++;
          else if (text === '>') depth--;
          else if (text === '>>') depth -= 2;
          if (depth <= 0) break;
        }
        k++;
      }
      if (tokens[k]?.text !== '(') continue;
      const close = callClose(tokens, k);
      if (tokens[close]?.text !== ')' || tokens[close + 1]?.text === '{')
        continue;
      const info = this.universe.resolve(name, tokens[i]!.start);
      if (!info || !(info.kind === 'interface' || info.isAbstract)) continue;
      this.add(
        tokens[i]!.start,
        tokens[close]!.end,
        `'${simpleName(info.name)}' is abstract; cannot be instantiated`,
      );
    }
  }

  /** String::up: a method reference to what the class does not have. */
  checkReferences() {
    const { tokens } = this;
    for (let i = 1; i < tokens.length - 1; i++) {
      const name = tokens[i + 1]!;
      if (tokens[i]!.text !== '::' || name.kind !== 'ident') continue;
      if (['>', ']'].includes(tokens[i - 1]!.text)) continue;
      const start = chainStart(tokens, i);
      if (start >= i) continue;
      const of = inferChain(this.ctx(name.start), start, i);
      if (!of || of.type.unsure || of.type.dims > 0) continue;
      const info =
        of.kind === 'type'
          ? of.info
          : this.universe.resolve(of.type.name, name.start);
      if (!info || this.openInfo(info)) continue;
      const { methods } = this.universe.members(of.type, name.start);
      if (!methods.some((method) => method.name === name.text))
        this.add(
          name.start,
          name.end,
          `Cannot resolve method '${name.text}'`,
          'unresolved',
        );
    }
  }

  /** A class that can be made and leaves a method it took over without a body. */
  checkUnimplemented() {
    const { tokens, model } = this;
    for (const cls of model.classes) {
      if (cls.kind === 'interface' || cls.kind === 'annotation') continue;
      if (cls.isAbstract || model.source[cls.bodyEnd] !== '}') continue;
      const constants =
        cls.kind === 'enum' &&
        model.classes.some(
          ({ outer, name }) =>
            outer === cls && name.endsWith(`new ${cls.name}`),
        );
      // An enum's constants with bodies are looked at one by one.
      if (constants || this.openInfo(cls)) continue;
      const missing = this.unimplemented(cls);
      if (!missing) continue;
      const { method, owner } = missing;
      const at = tokens.findIndex(({ start }) => start === cls.nameStart);
      const what = `abstract method '${method.name}(${method.params.map(({ type, varargs }) => (varargs ? typeString({ ...type, dims: type.dims - 1 }) + '...' : typeString(type))).join(', ')})' in '${simpleName(owner.name)}'`;
      const name = tokens[at]!;
      if (name.text === 'new') {
        let end = at + 1;
        while (tokens[end] && !['(', '{'].includes(tokens[end]!.text)) end++;
        this.add(
          tokens[at + 1]!.start,
          tokens[end - 1]!.end,
          `Class 'Anonymous class derived from ${simpleName(cls.supertypes[0]!.name)}' must implement ${what}`,
        );
      } else if (cls.name.includes('new '))
        this.add(
          name.start,
          name.end,
          `Enum constant '${name.text}' must implement ${what}`,
        );
      else {
        const [from, to] = heading(model, cls);
        this.add(
          from,
          to,
          `Class '${simpleName(cls.name)}' must ${cls.kind === 'class' ? 'either be declared abstract or ' : ''}implement ${what}`,
        );
      }
    }
  }

  /** The first abstract method of a class and its parents that none of them gives a body. */
  private unimplemented(cls: ClassDecl) {
    const offset = cls.bodyStart + 1;
    const self = simpleType(
      cls.name,
      cls.typeParams.map(({ name }) => simpleType(name)),
    );
    const parents = this.universe.ancestors(self, offset);
    // What a class that is not abstract takes over it has already given bodies.
    const settled = new Set<ClassInfo>();
    for (const { info, type } of parents)
      if (info !== cls && info.kind === 'class' && !info.isAbstract)
        for (const above of this.universe.ancestors(type, offset))
          settled.add(above.info);
    const methods = parents.flatMap(({ info, type }) => {
      const bindings = bindingsFor(info, type);
      return info.methods
        .filter(({ isStatic }) => !isStatic)
        .map((method) => ({
          method,
          owner: info,
          params: method.params.map((param) =>
            substitute(this.universe.meant(param.type, info), bindings),
          ),
        }));
    });
    const bodies = methods.filter(({ method }) => !method.isAbstract);
    /** A type variable or a class not known may be any. */
    const open = (type: JType, method: MethodInfo) =>
      !isPrimitive(type) &&
      (method.typeParams.some(({ name }) => name === type.name) ||
        !this.universe.resolve(type.name, offset));
    return methods.find(
      ({ method, owner, params }) =>
        method.isAbstract &&
        !settled.has(owner) &&
        !(
          cls.kind === 'enum' &&
          ['name', 'ordinal', 'compareTo', 'getDeclaringClass'].includes(
            method.name,
          )
        ) &&
        !bodies.some(
          (body) =>
            body.method.name === method.name &&
            body.params.length === params.length &&
            body.params.every((type, index) => {
              const wanted = params[index]!;
              return (
                open(type, body.method) ||
                open(wanted, method) ||
                (type.dims === wanted.dims &&
                  simpleName(type.name) === simpleName(wanted.name))
              );
            }),
        ),
    );
  }

  checkArity(
    candidates: { params: { varargs?: boolean }[]; name: string }[],
    count: number,
    token: { start: number; end: number },
    name: string,
    owner: ClassInfo,
  ) {
    const fits = candidates.some(
      ({ params }) =>
        params.length === count ||
        (params.at(-1)?.varargs && count >= params.length - 1),
    );
    if (fits) return;
    if (candidates.length === 1) {
      const expected = candidates[0]!.params.length;
      this.add(
        token.start,
        token.end,
        `Expected ${expected} argument${expected === 1 ? '' : 's'} but found ${count}`,
      );
    } else {
      this.add(
        token.start,
        token.end,
        `Cannot resolve method '${name}' in '${simpleName(owner.name)}'`,
      );
    }
  }

  /** x.foo() and x.foo on own classes and JDK classes the editor knows fully. */
  checkQualified() {
    const tokens = this.tokens;
    for (let i = 1; i < tokens.length; i++) {
      const token = tokens[i]!;
      if (token.kind !== 'ident' || tokens[i - 1]?.text !== '.') continue;
      const dot = i - 1;
      const start = chainStart(tokens, dot);
      if (start >= dot) continue;
      // Package names (java.util.List) and imports are not member accesses, nor is
      // new java.io.FileReader(…).
      const head = tokens[start]!.text === 'new' ? start + 1 : start;
      // new Outer.Inner(): all of it the name of the class.
      if (
        head > start &&
        !tokens.slice(start, i).some(({ text }) => text === '(' || text === '[')
      )
        continue;
      const first = tokens[head]!;
      if (
        this.isPackage(first.text) &&
        !localsAt(this.model, first.start).some(
          (local) => local.name === first.text,
        )
      )
        continue;
      const before = tokens[start - 1]?.text;
      if (before === 'import' || before === 'package' || before === 'static')
        continue;
      const qualifier = inferChain(
        { model: this.model, universe: this.universe, offset: token.start },
        start,
        dot,
      );
      if (!qualifier || qualifier.type.unsure) continue;
      const info =
        qualifier.kind === 'type'
          ? qualifier.info
          : this.universe.resolve(qualifier.type.name, token.start);
      if (
        qualifier.kind === 'value' &&
        (qualifier.type.dims > 0 || isPrimitive(qualifier.type))
      ) {
        if (isPrimitive(qualifier.type) && qualifier.type.name !== 'void') {
          this.add(
            token.start,
            token.end,
            tokens[i + 1]?.text === '('
              ? `Cannot call methods on '${qualifier.type.name}' type`
              : `Cannot resolve symbol '${token.text}'`,
          );
        } else if (qualifier.type.dims > 0) {
          const call = tokens[i + 1]?.text === '(';
          const objectMethods = [
            'clone',
            'equals',
            'hashCode',
            'toString',
            'getClass',
            'notify',
            'notifyAll',
            'wait',
          ];
          if (call && !objectMethods.includes(token.text)) {
            const close = callClose(tokens, i + 1);
            const types = splitArguments(tokens, i + 1, close).map(([a, b]) =>
              expressionType(this.ctx(tokens[a]!.start), a, b),
            );
            if (types.every((type) => type && type.name !== '?'))
              this.add(
                token.start,
                token.end,
                `Cannot resolve method '${token.text}(${types.map((type) => typeString(type!)).join(', ')})'`,
              );
          } else if (!call && token.text !== 'length')
            this.add(
              token.start,
              token.end,
              `Cannot resolve symbol '${token.text}'`,
            );
        }
        continue;
      }
      if (!info || this.openInfo(info)) continue;
      const members = this.universe.members(qualifier.type, token.start);
      const isCall = tokens[i + 1]?.text === '(';
      if (isCall) {
        const candidates = members.methods.filter((m) => m.name === token.text);
        if (!candidates.length) {
          this.add(
            token.start,
            token.end,
            `Cannot resolve method '${token.text}' in '${simpleName(info.name)}'`,
            'unresolved',
          );
          continue;
        }
        const close = callClose(tokens, i + 1);
        if (tokens[close]?.text !== ')') continue;
        const args = splitArguments(tokens, i + 1, close);
        const list = { start: tokens[i + 1]!.start, end: tokens[close]!.end };
        this.checkArity(candidates, args.length, list, token.text, info);
        this.checkArgumentTypes(candidates, args, list, info, token.start);
      } else {
        if (members.fields.some((f) => f.name === token.text)) continue;
        // Map.Entry: the chain already read the nested class as the qualifier.
        if (qualifier.kind === 'type' && simpleName(info.name) === token.text)
          continue;
        if (
          qualifier.kind === 'type' &&
          (this.universe.resolve(`${info.name}.${token.text}`, token.start) ||
            ['class', 'this', 'super'].includes(token.text))
        )
          continue;
        if (token.text === 'length' && qualifier.type.dims > 0) continue;
        if (tokens[i + 1]?.text === '::') continue;
        this.add(
          token.start,
          token.end,
          `Cannot resolve symbol '${token.text}'`,
          'unresolved',
        );
      }
    }
  }

  /** A class whose supertypes are not all known may have members we cannot see. */
  openInfo(info: ClassInfo): boolean {
    const seen = new Set<string>();
    const visit = (current: ClassInfo): boolean => {
      if (seen.has(current.qualified)) return false;
      seen.add(current.qualified);
      for (const supertype of current.supertypes) {
        const parent =
          this.universe.resolve(this.universe.meant(supertype, current).name) ??
          jdkClass(supertype.name);
        if (!parent) {
          // Known by name only (java.lang.constant.Constable…): assumed to add nothing used to a
          // class of the JDK. What the person's own class takes from such a one is not known.
          if (
            ['Enum', 'Record', 'Object'].includes(simpleName(supertype.name)) ||
            (knownNames.has(simpleName(supertype.name)) &&
              jdkClass(current.qualified) === current)
          )
            continue;
          return true;
        }
        if (visit(parent)) return true;
      }
      return false;
    };
    return visit(info);
  }
}

export function diagnose(
  source: string,
  project: FileModel[] = [],
  /** The file's name (`Solution.java`), when it is known: a public class has to be called so too. */
  fileName?: string,
): JavaDiagnostic[] {
  try {
    return [
      ...new Checker(source, project).run(),
      ...(fileName ? misnamed(analysis(source), fileName) : []),
    ];
  } catch {
    return [];
  }
}

/** The heading of a class without its annotations: public class A extends B implements C. */
function heading(
  { tokens }: FileModel,
  { nameStart, bodyStart }: ClassDecl,
): [number, number] {
  const at = tokens.findIndex(({ start }) => start === nameStart);
  let from = at - 1;
  // Back over its modifiers, to the end of what stands before it.
  while (from > 0 && !/^[;{}]$/.test(tokens[from - 1]!.text)) from--;
  for (let j = from; j < at; j++) {
    if (tokens[j]!.text !== '@' || tokens[j + 1]?.text === 'interface')
      continue;
    j++;
    while (tokens[j + 1]?.text === '.') j += 2;
    if (tokens[j + 1]?.text === '(') j = callClose(tokens, j + 1);
    from = j + 1;
  }
  const last = tokens
    .filter(({ start }) => nameStart <= start && start < bodyStart)
    .at(-1);
  return [tokens[Math.max(0, from)]!.start, last!.end];
}

/** A public class of another name than its file, marked as IntelliJ does: its whole heading. */
function misnamed(model: FileModel, fileName: string): JavaDiagnostic[] {
  const { tokens } = model;
  return model.classes.flatMap((cls) => {
    const { name, outer, nameStart, bodyStart } = cls;
    if (outer || name + '.java' === fileName) return [];
    const at = tokens.findIndex(({ start }) => start === nameStart);
    let from = at - 1;
    // Back over its modifiers, to the end of what stands before it.
    while (from > 0 && !/^[;{}]$/.test(tokens[from - 1]!.text)) from--;
    const heading = tokens.slice(Math.max(0, from), at);
    const open = heading.findIndex(({ text }) => text === 'public');
    if (at < 1 || open < 0) return [];
    const last = tokens
      .slice(at)
      .filter(({ start }) => start < bodyStart)
      .at(-1);
    return [
      {
        from: heading[open]!.start,
        to: (last ?? tokens[at]!).end,
        message: `Class '${name}' is public, should be declared in a file named '${name}.java'`,
        severity: 'error' as const,
        style: 'squiggle' as const,
      },
    ];
  });
}

export { resolveCall };
