/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { codeTokens, tokenize, type Token } from './lexer';

/**
 * A recursive-descent reading of a Java file that reports syntax errors the way IntelliJ's
 * parser does ("';' expected", "')' expected", "Expression expected"…), recovering after
 * each one, and records the statements the semantic checks need.
 */

export type Diagnostic = {
  from: number;
  to: number;
  message: string;
  severity: 'error' | 'warning';
};

/** A local variable declarator: Type name = initializer. Token indexes. */
export type Declaration = {
  typeStart: number;
  typeEnd: number;
  name: number;
  init?: [number, number];
  dims: number;
  final?: boolean;
  field?: boolean;
};
export type Assignment = {
  target: [number, number];
  value: [number, number];
  operator: string;
};
export type ReturnStatement = { keyword: number; value?: [number, number] };
export type ExpressionStatement = { range: [number, number]; valid: boolean };

export type ParseResult = {
  tokens: Token[];
  diagnostics: Diagnostic[];
  declarations: Declaration[];
  assignments: Assignment[];
  returns: ReturnStatement[];
  statements: ExpressionStatement[];
  /** Identifiers used as values (not member names, types or labels). */
  names: number[];
  /** Unqualified method calls (index of the name). */
  calls: number[];
  /** First identifiers of the types written (declarations, new, casts, generics…). */
  types: number[];
  /** Statements after return/throw/break/continue in the same block. */
  unreachable: number[];
  /** break/continue outside a loop or switch. */
  strayJumps: number[];
  /** Conditions of if, while and do (token ranges inside the parentheses). */
  conditions: [number, number][];
  /** What stands in the brackets of an array: t[i], new int[n]. */
  indexes: [number, number][];
  /** Modifiers written twice (public public). */
  repeated: number[];
};

const primitives = new Set([
  'boolean',
  'byte',
  'char',
  'short',
  'int',
  'long',
  'float',
  'double',
]);
const modifiers = new Set([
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
]);
const assignOps = new Set([
  '=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '<<=',
]);
const binaryLevels: string[][] = [
  ['||'],
  ['&&'],
  ['|'],
  ['^'],
  ['&'],
  ['==', '!='],
  ['<', '>', '<=', '>=', 'instanceof'],
  ['<<', '>>', '>>>'],
  ['+', '-'],
  ['*', '/', '%'],
];

/** Operators that make a value and no statement ("<" and ">" may be of a type's arguments). */
const valueOperators = new Set([
  ...binaryLevels.flat().filter((op) => !/^[<>]+$/.test(op)),
  '!',
  '~',
  '?',
  '->',
]);

class ParseError extends Error {}

class Parser {
  readonly tokens: Token[];
  i = 0;
  readonly result: ParseResult;
  /** Loops and switches around the statement being read. */
  private breakable = 0;
  /** The labels around the cursor: "break szukaj;" may leave any statement that has one. */
  private labels: string[] = [];
  private loops = 0;
  /** Switch blocks the statements are in. */
  switchDepth = 0;
  /** Where the member being read starts, and its modifiers. */
  memberStart = 0;
  memberModifiers = new Set<string>();
  /** The simple name of the class whose body is being read. */
  className?: string;
  private steps = 0;

  constructor(readonly source: string) {
    this.tokens = codeTokens(tokenize(source));
    this.result = {
      tokens: this.tokens,
      diagnostics: [],
      declarations: [],
      assignments: [],
      returns: [],
      statements: [],
      names: [],
      calls: [],
      types: [],
      unreachable: [],
      strayJumps: [],
      conditions: [],
      indexes: [],
      repeated: [],
    };
  }

  // ------------------------------------------------------------------ tokens

  get t() {
    return this.tokens[this.i];
  }

  text(offset = 0) {
    return this.tokens[this.i + offset]?.text;
  }

  is(...texts: string[]) {
    const text = this.text();
    return text !== undefined && texts.includes(text);
  }

  isIdent(offset = 0) {
    const token = this.tokens[this.i + offset];
    return token?.kind === 'ident';
  }

  /** ">>", ">>>", ">>=" written as adjacent ">" tokens. */
  shiftAt(): string | undefined {
    if (this.text() !== '>') return undefined;
    const a = this.tokens[this.i]!;
    const b = this.tokens[this.i + 1];
    if (!b || b.start !== a.end) return undefined;
    if (b.text === '>=') return '>>=';
    if (b.text !== '>') return undefined;
    const c = this.tokens[this.i + 2];
    if (c && c.start === b.end && (c.text === '>' || c.text === '>='))
      return c.text === '>' ? '>>>' : '>>>=';
    return '>>';
  }

  next() {
    this.guard();
    return this.tokens[this.i++];
  }

  guard() {
    if (++this.steps > this.tokens.length * 40 + 1000)
      throw new ParseError('too many steps');
  }

  eat(text: string) {
    if (this.text() === text) {
      this.i++;
      return true;
    }
    return false;
  }

  /** The end of the token before the cursor, where IntelliJ reports a missing token. */
  afterPrevious() {
    const previous = this.tokens[this.i - 1];
    return previous ? previous.end : 0;
  }

  error(from: number, to: number, message: string) {
    const list = this.result.diagnostics;
    if (list.some((d) => d.from === from && d.message === message)) return;
    // One error per place, as the parser recovers.
    if (list.some((d) => d.from === from && d.to === to)) return;
    list.push({ from, to, message, severity: 'error' });
  }

  /** A token that should be here: reported after the previous token when missing. */
  expect(text: string) {
    if (this.eat(text)) return true;
    const at = this.afterPrevious();
    this.error(at, at, `'${text}' expected`);
    return false;
  }

  expectIdent() {
    if (this.isIdent()) {
      this.i++;
      return true;
    }
    const at = this.afterPrevious();
    this.error(at, at, 'Identifier expected');
    return false;
  }

  /** Where a value has to stand and none does, as IntelliJ says it. */
  missing(message = 'Expression expected') {
    const at = this.afterPrevious();
    this.error(at, at, message);
  }

  /** An expression that has to be here; false when there is none. */
  value(message?: string) {
    const start = this.i;
    this.expression();
    if (this.i > start) return true;
    this.missing(message);
    return false;
  }

  unexpected() {
    const token = this.t;
    if (token) this.error(token.start, token.end, 'Unexpected token');
  }

  // ------------------------------------------------------------------ declarations

  parse() {
    try {
      this.compilationUnit();
    } catch (error) {
      if (!(error instanceof ParseError)) throw error;
    }
    return this.result;
  }

  compilationUnit() {
    if (this.is('package')) {
      this.i++;
      this.qualifiedName();
      this.expect(';');
    }
    while (this.is('import')) {
      this.i++;
      this.eat('static');
      this.qualifiedName(true);
      this.expect(';');
    }
    while (this.t) {
      const start = this.i;
      if (this.eat(';')) continue;
      this.modifiers();
      if (this.isTypeDeclarationStart()) {
        this.typeDeclaration();
      } else {
        const token = this.t;
        if (token)
          this.error(token.start, token.end, "'class' or 'interface' expected");
        if (this.i === start) this.i++;
        this.skipTo(['class', 'interface', 'enum', 'record', '@', 'public']);
      }
    }
  }

  qualifiedName(wildcard = false) {
    this.expectIdent();
    while (this.is('.')) {
      this.i++;
      if (wildcard && this.eat('*')) return;
      this.expectIdent();
    }
  }

  skipTo(texts: string[]) {
    while (this.t && !texts.includes(this.text()!)) this.next();
  }

  modifiers() {
    const seen = new Set<string>();
    for (;;) {
      if (this.is('@') && this.text(1) !== 'interface') {
        this.annotation();
        continue;
      }
      if (this.is('non') && this.text(1) === '-' && this.text(2) === 'sealed') {
        this.i += 3;
        continue;
      }
      if (this.t && modifiers.has(this.text()!)) {
        // "default ->" or "default:" inside a switch is not a modifier.
        if (
          this.is('default') &&
          (this.text(1) === ':' || this.text(1) === '->')
        )
          return;
        const text = this.text()!;
        if (seen.has(text) && !this.result.repeated.includes(this.i))
          this.result.repeated.push(this.i);
        seen.add(text);
        this.i++;
        continue;
      }
      return;
    }
  }

  annotation() {
    this.expect('@');
    this.qualifiedName();
    if (this.is('(')) this.balanced('(', ')');
  }

  /** Skips a bracketed group, reporting a missing closer. */
  balanced(open: string, close: string) {
    const start = this.i;
    let depth = 0;
    // @SuppressWarnings({"unchecked", "rawtypes"}): braces of its own are no end of it.
    let braces = 0;
    while (this.t) {
      const text = this.next()!.text;
      if (text === open) depth++;
      else if (text === close && --depth === 0) return;
      if (text === '{') braces++;
      else if (text === '}' && braces > 0) braces--;
      else if (text === ';' || text === '}') break;
    }
    if (depth > 0 && this.i > start) {
      this.i--;
      const at = this.afterPrevious();
      this.error(at, at, `'${close}' expected`);
      this.i++;
    }
  }

  isTypeDeclarationStart() {
    return (
      this.is('class', 'interface', 'enum') ||
      (this.is('@') && this.text(1) === 'interface') ||
      (this.is('record') &&
        this.isIdent(1) &&
        (this.text(2) === '(' || this.text(2) === '<'))
    );
  }

  typeDeclaration() {
    const kind = this.is('@')
      ? ((this.i += 2), 'annotation')
      : this.next()!.text;
    const name = this.isIdent() ? this.text() : undefined;
    this.expectIdent();
    if (this.is('<')) this.typeParameters();
    if (kind === 'record' && this.is('(')) this.parameters();
    for (;;) {
      if (
        this.eat('extends') ||
        this.eat('implements') ||
        this.eat('permits')
      ) {
        this.typeList();
        continue;
      }
      break;
    }
    if (!this.is('{')) {
      this.expect('{');
      return;
    }
    const outer = this.className;
    this.className = name;
    try {
      this.classBody(kind);
    } finally {
      this.className = outer;
    }
  }

  typeList() {
    do {
      if (!this.type()) this.missing('Identifier expected');
    } while (this.eat(','));
  }

  typeParameters() {
    this.expect('<');
    while (this.t && !this.is('>')) {
      this.annotationsOnly();
      this.expectIdent();
      if (this.eat('extends')) {
        this.type();
        while (this.eat('&')) this.type();
      }
      if (!this.eat(',')) break;
    }
    this.expect('>');
  }

  annotationsOnly() {
    while (this.is('@') && this.text(1) !== 'interface') this.annotation();
  }

  classBody(kind: string) {
    this.expect('{');
    if (kind === 'enum') this.enumConstants();
    while (this.t && !this.is('}')) {
      const start = this.i;
      this.member(kind);
      if (this.i === start) {
        this.unexpected();
        this.i++;
      }
    }
    this.expect('}');
  }

  enumConstants() {
    while (this.t && !this.is(';', '}')) {
      this.annotationsOnly();
      if (!this.isIdent()) break;
      this.i++;
      if (this.is('(')) this.arguments();
      if (this.is('{')) this.classBody('class');
      if (!this.eat(',')) break;
    }
    this.eat(';');
  }

  member(kind: string) {
    if (this.eat(';')) return;
    const loops = this.loops;
    const breakable = this.breakable;
    const labels = this.labels;
    this.loops = 0;
    this.breakable = 0;
    this.labels = [];
    try {
      this.memberBody(kind);
    } finally {
      this.loops = loops;
      this.breakable = breakable;
      this.labels = labels;
    }
  }

  memberBody(kind: string) {
    this.memberStart = this.i;
    const modifiersFrom = this.i;
    this.modifiers();
    this.memberModifiers = new Set(
      this.tokens.slice(modifiersFrom, this.i).map((t) => t.text),
    );
    if (this.is('{')) {
      this.block();
      return;
    }
    if (this.isTypeDeclarationStart()) {
      this.typeDeclaration();
      return;
    }
    if (this.is('<')) this.typeParameters();
    // Constructor: Name( — or a compact record constructor: Name {
    if (this.isIdent() && this.text(1) === '(') {
      if (this.className && this.text() !== this.className)
        this.error(
          this.t!.start,
          this.t!.end,
          'Method return type missing or constructor name does not match class name',
        );
      this.i++;
      this.parameters();
      this.throwsClause();
      if (this.is('{')) this.block();
      else this.expect('{');
      return;
    }
    if (kind === 'record' && this.isIdent() && this.text(1) === '{') {
      this.i++;
      this.block();
      return;
    }
    const typeStart = this.i;
    if (!this.type()) {
      const token = this.t;
      if (token && token.text !== '}') {
        // A statement written directly in a class body.
        this.error(
          token.start,
          token.end,
          this.isIdent() ? 'Unexpected token' : 'Unexpected token',
        );
        this.skipStatementInClass();
      }
      return;
    }
    if (!this.isIdent()) {
      // "int count" — a type alone, or a statement like "count++;" in the class body.
      if (this.i === typeStart + 1 && this.t && !this.is(';', '}')) {
        this.error(
          this.tokens[typeStart]!.start,
          this.tokens[typeStart]!.end,
          'Unexpected token',
        );
        this.skipStatementInClass();
        return;
      }
      this.expectIdent();
      this.eat(';');
      return;
    }
    this.i++;
    if (this.is('(')) {
      this.parameters();
      while (this.is('[') && this.text(1) === ']') this.i += 2;
      this.throwsClause();
      if (this.eat('default')) {
        if (this.is('{')) this.arrayInitializer();
        else if (this.is('@')) this.annotation();
        else this.expression();
        this.expect(';');
        return;
      }
      if (this.is('{')) {
        this.block();
        return;
      }
      if (!this.eat(';')) {
        const at = this.afterPrevious();
        this.error(at, at, "'{' or ';' expected");
      } else if (
        kind !== 'interface' &&
        kind !== 'annotation' &&
        !this.memberModifiers.has('abstract') &&
        !this.memberModifiers.has('native')
      ) {
        // void f(); in a class.
        this.error(
          this.tokens[this.memberStart]!.start,
          this.tokens[this.i - 1]!.end,
          "Method body or 'abstract' modifier expected",
        );
      }
      return;
    }
    this.variableDeclaratorsRest(typeStart, this.i - 1, true);
    this.expectSemicolon();
  }

  skipStatementInClass() {
    while (this.t && !this.is(';', '}', '{')) this.next();
    if (this.is('{')) this.block();
    else this.eat(';');
  }

  throwsClause() {
    if (this.eat('throws')) this.typeList();
  }

  parameters() {
    this.expect('(');
    while (this.t && !this.is(')')) {
      const start = this.i;
      this.modifiers();
      if (!this.type()) {
        if (this.is(')', '{', ';')) break;
        this.error(this.t!.start, this.t!.end, 'Unexpected token');
        this.i++;
        continue;
      }
      this.eat('...');
      if (this.isIdent() || this.is('this')) this.i++;
      else this.expectIdent();
      while (this.is('[') && this.text(1) === ']') this.i += 2;
      if (!this.eat(',')) break;
      if (this.i === start) break;
    }
    this.expect(')');
  }

  /** A type at the cursor (consumed), or false. */
  type(): boolean {
    this.annotationsOnly();
    if (this.t && (primitives.has(this.text()!) || this.is('void'))) {
      this.i++;
    } else if (this.isIdent() || this.is('var')) {
      if (this.isIdent()) this.result.types.push(this.i);
      this.i++;
      if (this.is('<')) this.typeArguments();
      while (this.is('.') && (this.isIdent(1) || this.text(1) === '@')) {
        this.i++;
        this.annotationsOnly();
        this.i++;
        if (this.is('<')) this.typeArguments();
      }
    } else {
      return false;
    }
    while (this.is('[') && this.text(1) === ']') this.i += 2;
    return true;
  }

  typeArguments(diamond = false) {
    this.expect('<');
    if (diamond && this.eat('>')) return;
    for (;;) {
      this.annotationsOnly();
      if (this.eat('?')) {
        if (this.eat('extends') || this.eat('super')) this.type();
      } else if (!this.type()) {
        const at = this.afterPrevious();
        this.error(at, at, 'Identifier expected');
        break;
      }
      if (!this.eat(',')) break;
    }
    if (!this.eat('>')) {
      const at = this.afterPrevious();
      this.error(at, at, "'>' or ',' expected");
    }
  }

  /** Whether a type followed by a name (a declaration) starts here, without consuming. */
  declarationAhead(): boolean {
    const start = this.i;
    const errors = this.result.diagnostics.length;
    const types = this.result.types.length;
    try {
      this.annotationsOnly();
      while (
        this.is('final') ||
        (this.is('@') && this.text(1) !== 'interface')
      ) {
        if (this.is('final')) this.i++;
        else this.annotation();
      }
      if (!this.type()) return false;
      return this.isIdent() && !['instanceof'].includes(this.text()!);
    } finally {
      this.i = start;
      this.result.diagnostics.length = errors;
      this.result.types.length = types;
    }
  }

  variableDeclaratorsRest(typeStart: number, typeEnd: number, field = false) {
    for (;;) {
      const name = this.i - 1;
      let dims = 0;
      while (this.is('[') && this.text(1) === ']') {
        this.i += 2;
        dims++;
      }
      let init: [number, number] | undefined;
      if (this.eat('=')) {
        const start = this.i;
        if (this.is('{')) this.arrayInitializer();
        else if (!this.value()) return;
        init = [start, this.i];
      }
      // Among the modifiers before the type, not in the statement before them.
      let before = typeStart - 1;
      while (
        before >= 0 &&
        !['final', ';', '{', '}', '(', ':'].includes(this.tokens[before]!.text)
      )
        before--;
      const isFinal = this.tokens[before]?.text === 'final';
      this.result.declarations.push({
        typeStart,
        typeEnd,
        name,
        init,
        dims,
        final: isFinal || undefined,
        field: field || undefined,
      });
      if (!this.eat(',')) return;
      if (!this.expectIdent()) return;
    }
  }

  arrayInitializer() {
    this.expect('{');
    while (this.t && !this.is('}')) {
      const start = this.i;
      if (this.is('{')) this.arrayInitializer();
      else this.expression();
      if (this.i === start) {
        if (!this.is(',')) break;
        // {,} is an empty one.
        if (this.text(1) !== '}') this.missing();
      }
      if (!this.eat(',') && !this.is('}')) this.missing("',' expected");
    }
    if (this.expect('}')) return;
    // {1, >= 1}: the brace that ends it is not the method's.
    let end = this.i;
    while (
      this.tokens[end] &&
      !['{', '}', ';'].includes(this.tokens[end]!.text)
    )
      end++;
    if (this.tokens[end]?.text !== '}') return;
    this.unexpected();
    this.i = end + 1;
  }

  /** ';' after a statement: IntelliJ reports it right after the previous token. */
  expectSemicolon() {
    if (this.eat(';')) return;
    const at = this.afterPrevious();
    this.error(at, at, "';' expected");
  }

  // ------------------------------------------------------------------ statements

  block() {
    this.expect('{');
    this.blockStatements();
    if (!this.eat('}')) {
      const at = this.afterPrevious();
      this.error(at, at, "'}' expected");
    }
  }

  blockStatements() {
    let ended = false;
    while (this.t && !this.is('}')) {
      if (this.switchDepth > 0 && this.is('case', 'default')) {
        // Labels of an enclosing switch end the run of statements.
        if (this.is('case') || this.text(1) === ':' || this.text(1) === '->')
          return;
      }
      const start = this.i;
      if (ended) this.result.unreachable.push(this.i);
      ended = false;
      const kind = this.blockStatement();
      if (kind === 'jump') ended = true;
      if (this.i === start) {
        this.unexpected();
        this.i++;
      }
    }
  }

  /** One statement; returns 'jump' for return/throw/break/continue. */
  blockStatement(): 'jump' | 'other' {
    if (
      this.is('class', 'interface', 'enum') ||
      (this.is('record') && this.isIdent(1))
    ) {
      this.typeDeclaration();
      return 'other';
    }
    if (
      this.is('final', 'abstract', 'static') ||
      (this.is('@') && this.text(1) !== 'interface')
    ) {
      const start = this.i;
      this.modifiers();
      if (this.isTypeDeclarationStart()) {
        this.typeDeclaration();
        return 'other';
      }
      const typeStart = this.i;
      if (this.type() && this.isIdent()) {
        const typeEnd = this.i;
        this.i++;
        this.variableDeclaratorsRest(typeStart, typeEnd);
        this.expectSemicolon();
        return 'other';
      }
      this.i = start;
    }
    // "yield w * h;" gives a value, it does not declare a "w" of a type "yield".
    if (this.is('yield') && !['=', '.'].includes(this.text(1) ?? ''))
      return this.statement();
    if (
      (this.isIdent() || primitives.has(this.text() ?? '') || this.is('var')) &&
      this.declarationAhead()
    ) {
      const typeStart = this.i;
      this.type();
      const typeEnd = this.i;
      this.i++;
      this.variableDeclaratorsRest(typeStart, typeEnd);
      this.expectSemicolon();
      return 'other';
    }
    return this.statement();
  }

  statement(): 'jump' | 'other' {
    const token = this.t;
    if (!token) return 'other';
    switch (token.text) {
      case '{':
        this.block();
        return 'other';
      case ';':
        this.i++;
        return 'other';
      case 'if':
        this.i++;
        this.parenthesized(true);
        this.embedded();
        if (this.eat('else')) this.embedded();
        return 'other';
      case 'while': {
        this.i++;
        const forever = this.text(1) === 'true' && this.text(2) === ')';
        this.parenthesized(true);
        const bodyStart = this.i;
        this.loop(() => this.embedded());
        return forever && !this.breaksOut(bodyStart, this.i) ? 'jump' : 'other';
      }
      case 'do':
        this.i++;
        this.loop(() => this.embedded());
        this.expect('while');
        this.parenthesized(true);
        this.expectSemicolon();
        return 'other';
      case 'for': {
        this.i++;
        // for (…; ; …) with no condition loops forever.
        const header = this.i;
        let forever = false;
        if (this.is('(')) {
          let depth = 0;
          let semicolons = 0;
          for (let j = header; j < this.tokens.length; j++) {
            const text = this.tokens[j]!.text;
            if (text === '(') depth++;
            else if (text === ')' && --depth === 0) break;
            else if (text === ';' && depth === 1) {
              semicolons++;
              if (semicolons === 2 && this.tokens[j - 1]!.text === ';')
                forever = true;
            }
          }
        }
        this.forHeader();
        const bodyStart = this.i;
        this.loop(() => this.embedded());
        return forever && !this.breaksOut(bodyStart, this.i) ? 'jump' : 'other';
      }
      case 'try':
        this.tryStatement();
        return 'other';
      case 'switch':
        this.switchConstruct(false);
        return 'other';
      case 'synchronized':
        this.i++;
        this.parenthesized();
        this.block();
        return 'other';
      case 'return': {
        const keyword = this.i++;
        if (this.is(';') || this.is('}')) {
          this.result.returns.push({ keyword });
        } else {
          const start = this.i;
          this.expression();
          this.result.returns.push({ keyword, value: [start, this.i] });
        }
        this.expectSemicolon();
        return 'jump';
      }
      case 'throw':
        this.i++;
        this.value();
        this.expectSemicolon();
        return 'jump';
      case 'break':
      case 'continue': {
        const keyword = this.i++;
        if (
          !this.labels.includes(this.t?.text ?? '') &&
          ((token.text === 'break' && !this.breakable) ||
            (token.text === 'continue' && !this.loops))
        ) {
          this.result.strayJumps.push(keyword);
        }
        if (this.isIdent()) this.i++;
        this.expectSemicolon();
        return 'jump';
      }
      case 'yield':
        if (!this.is('=') && this.text(1) !== '=' && this.text(1) !== '.') {
          this.i++;
          this.value();
          this.expectSemicolon();
          return 'jump';
        }
        break;
      case 'assert':
        this.i++;
        if (this.value('Boolean expression expected') && this.eat(':'))
          this.value();
        this.expectSemicolon();
        return 'other';
      case 'else': {
        this.error(token.start, token.end, "'else' without 'if'");
        this.i++;
        return 'other';
      }
      case 'catch':
      case 'finally':
        this.error(token.start, token.end, `'${token.text}' without 'try'`);
        this.i++;
        if (this.is('(')) this.balanced('(', ')');
        if (this.is('{')) this.block();
        return 'other';
      case ')':
      case ']':
        this.error(token.start, token.end, 'Unexpected token');
        this.i++;
        return 'other';
      case 'case':
      case 'default': {
        if (
          token.text === 'default' &&
          this.text(1) !== ':' &&
          this.text(1) !== '->'
        )
          break;
        // A case label outside any switch.
        const from = this.i;
        while (this.t && !this.is(':', '->', ';', '{', '}')) this.i++;
        const end = this.is(':', '->')
          ? this.t!.end
          : this.tokens[this.i - 1]!.end;
        if (!this.eat(':')) this.eat('->');
        this.error(
          this.tokens[from]!.start,
          end,
          'Case statement outside switch',
        );
        return 'other';
      }
    }
    // void inner() { inside a method (a "}" is missing above): IntelliJ reads a declaration
    // "void inner" and stops at the "(".
    if (
      (token.text === 'void' || (this.isIdent() && this.declarationAhead())) &&
      this.methodHeaderAhead()
    ) {
      this.type();
      this.i++;
      const open = this.t!;
      this.error(open.start, open.end, "';' expected");
      this.i++;
      if (this.is(')')) {
        this.error(this.t!.start, this.t!.end, 'Expression expected');
        this.i++;
      } else {
        while (this.t && !this.is(')', '{', ';')) this.i++;
        this.eat(')');
      }
      while (this.is('throws') || (this.isIdent() && !this.is('{'))) this.i++;
      if (this.is('{')) this.block();
      return 'other';
    }
    // Labeled statement.
    if (this.isIdent() && this.text(1) === ':') {
      this.labels.push(token.text);
      this.i += 2;
      const kind = this.statement();
      this.labels.pop();
      return kind;
    }
    const start = this.i;
    const errorsBefore = this.result.diagnostics.length;
    const valid = this.expressionStatement();
    // An unexpected token is gone over; what follows it is a statement of its own.
    if (valid === undefined) return 'other';
    this.result.statements.push({ range: [start, this.i], valid });
    if (
      !valid &&
      this.i > start &&
      this.result.diagnostics.length === errorsBefore
    ) {
      const first = this.tokens[start]!;
      const last = this.is(';') ? this.t! : this.tokens[this.i - 1]!;
      this.error(first.start, last.end, 'Not a statement');
      this.eat(';');
      return 'other';
    }
    this.expectSemicolon();
    return 'other';
  }

  loop(body: () => void) {
    this.loops++;
    this.breakable++;
    try {
      body();
    } finally {
      this.loops--;
      this.breakable--;
    }
  }

  /** The statement of an if/while/for: a declaration there is an error in Java. */
  embedded() {
    if (!this.t || this.is('}')) {
      const at = this.afterPrevious();
      this.error(at, at, 'Statement expected');
      return;
    }
    this.blockStatement();
  }

  /** A break in tokens from..to that leaves this loop (not one of a nested loop or switch). */
  breaksOut(from: number, to: number) {
    let nested = 0;
    const closers: number[] = [];
    for (let j = from; j < to; j++) {
      const text = this.tokens[j]!.text;
      if (['for', 'while', 'do', 'switch'].includes(text)) {
        // The nested construct's body: count it as nested until its block closes.
        nested++;
        let k = j + 1;
        if (this.tokens[k]?.text === '(') {
          let depth = 0;
          for (; k < to; k++) {
            if (this.tokens[k]!.text === '(') depth++;
            else if (this.tokens[k]!.text === ')' && --depth === 0) break;
          }
          k++;
        }
        if (this.tokens[k]?.text === '{') {
          let depth = 0;
          for (let m = k; m < to; m++) {
            if (this.tokens[m]!.text === '{') depth++;
            else if (this.tokens[m]!.text === '}' && --depth === 0) {
              closers.push(m);
              break;
            }
          }
        } else nested--;
      }
      while (closers.length && j > closers.at(-1)!) {
        closers.pop();
        nested--;
      }
      if (text === 'break' && nested === 0) return true;
      if (text === 'break' && this.tokens[j + 1]?.kind === 'ident') return true;
    }
    return false;
  }

  /** "Type name(" ahead: a method header where a statement should be. */
  methodHeaderAhead() {
    const start = this.i;
    try {
      if (!this.type()) return false;
      if (!this.isIdent()) return false;
      return this.text(1) === '(';
    } finally {
      this.i = start;
    }
  }

  parenthesized(condition = false) {
    if (!this.is('(')) {
      this.expect('(');
      return;
    }
    this.i++;
    if (this.is(')')) {
      const at = this.afterPrevious();
      this.error(at, at, 'Expression expected');
    } else {
      const start = this.i;
      if (this.value() && condition)
        this.result.conditions.push([start, this.i]);
    }
    this.expect(')');
  }

  forHeader() {
    if (!this.expect('(')) return;
    // for (Type x : items)
    if (this.declarationAhead()) {
      const start = this.i;
      this.modifiers();
      const typeStart = this.i;
      this.type();
      const typeEnd = this.i;
      this.i++;
      if (this.eat(':')) {
        this.value();
        this.expect(')');
        return;
      }
      this.i = start;
      this.modifiers();
      this.type();
      this.i++;
      this.variableDeclaratorsRest(typeStart, typeEnd);
    } else if (!this.is(';')) {
      this.expressionList(true);
    }
    this.expectSemicolon();
    if (!this.is(';')) this.expression();
    this.expectSemicolon();
    if (!this.is(')')) this.expressionList(true);
    this.expect(')');
  }

  /** Expressions after one another, in the header of a for each of them a statement. */
  expressionList(statements = false) {
    for (;;) {
      const start = this.i;
      this.expression();
      if (
        statements &&
        this.i > start &&
        !this.isStatementExpression(start, this.i)
      )
        this.error(
          this.tokens[start]!.start,
          this.tokens[this.i - 1]!.end,
          'Not a statement',
        );
      if (!this.eat(',') || this.i === start) return;
    }
  }

  tryStatement() {
    this.i++;
    const withResources = this.is('(');
    if (this.eat('(')) {
      while (this.t && !this.is(')')) {
        const start = this.i;
        if (this.declarationAhead()) {
          this.modifiers();
          const typeStart = this.i;
          this.type();
          const typeEnd = this.i;
          this.i++;
          this.variableDeclaratorsRest(typeStart, typeEnd);
        } else {
          this.expression();
        }
        if (!this.eat(';') || this.i === start) break;
      }
      this.expect(')');
    }
    this.block();
    let handlers = 0;
    while (this.is('catch')) {
      handlers++;
      this.i++;
      this.expect('(');
      this.modifiers();
      this.type();
      while (this.eat('|')) this.type();
      this.expectIdent();
      this.expect(')');
      this.block();
    }
    if (this.eat('finally')) {
      handlers++;
      this.block();
    }
    // try-with-resources may stand alone.
    if (!handlers && !withResources && this.tokens[this.i - 1]?.text === '}') {
      const at = this.afterPrevious();
      this.error(at, at, "'catch' or 'finally' expected");
    }
  }

  /** switch statement or expression, old (case X:) or new (case X ->) style. */
  switchConstruct(expression: boolean) {
    this.i++;
    this.parenthesized();
    if (!this.expect('{')) return;
    this.breakable++;
    try {
      while (this.t && !this.is('}')) {
        const start = this.i;
        if (this.is('case') || this.is('default')) {
          const isDefault = this.is('default');
          this.i++;
          if (!isDefault) this.caseLabels();
          if (this.eat('->')) {
            if (this.is('{')) this.block();
            else if (this.is('throw')) this.statement();
            else {
              const exprStart = this.i;
              this.expression();
              if (!expression) {
                const valid = this.isStatementExpression(exprStart, this.i);
                if (!valid && this.i > exprStart) {
                  this.error(
                    this.tokens[exprStart]!.start,
                    this.tokens[this.i - 1]!.end,
                    'Not a statement',
                  );
                }
              }
              this.expectSemicolon();
            }
          } else {
            if (!this.eat(':')) {
              const at = this.afterPrevious();
              this.error(at, at, "':' or '->' expected");
            }
            this.switchDepth++;
            try {
              this.blockStatements();
            } finally {
              this.switchDepth--;
            }
          }
        } else {
          this.error(
            this.t!.start,
            this.t!.end,
            "'case', 'default' or '}' expected",
          );
          this.blockStatements();
        }
        if (this.i === start) this.i++;
      }
    } finally {
      this.breakable--;
    }
    this.expect('}');
  }

  /** A name (or Type.NAME) that ends a case label: consumed when "->", ":" or "," follows. */
  labelName() {
    let j = this.i;
    if (this.tokens[j]?.kind !== 'ident') return false;
    while (
      this.tokens[j + 1]?.text === '.' &&
      this.tokens[j + 2]?.kind === 'ident'
    )
      j += 2;
    if (!['->', ':', ','].includes(this.tokens[j + 1]?.text ?? ''))
      return false;
    for (let k = this.i; k <= j; k++)
      if (this.tokens[k]!.kind === 'ident') this.result.names.push(k);
    this.i = j + 1;
    return true;
  }

  caseLabels() {
    const outer = this.labelArrow;
    this.labelArrow = this.nextArrow();
    this.caseLabelList();
    this.labelArrow = outer;
  }

  caseLabelList() {
    for (;;) {
      // Patterns: case Type name [when cond], case Point(int x, var y), or constants.
      if (this.declarationAhead() || this.recordPatternAhead()) {
        this.pattern();
      } else if (this.eat('null')) {
        // case null, default
      } else if (this.labelName()) {
        // case UP -> …: a constant's name (not a lambda UP -> …).
      } else {
        const start = this.i;
        this.ternary();
        if (this.i === start)
          this.missing("Expression, pattern, 'default' or 'null' expected");
      }
      if (this.is('when')) {
        this.i++;
        this.value();
      }
      if (!this.eat(',')) return;
      if (this.eat('default')) return;
    }
  }

  /** case Point(…): a constant is never a call, so a name before "(" is a record taken apart. */
  recordPatternAhead() {
    const start = this.i;
    const errors = this.result.diagnostics.length;
    const types = this.result.types.length;
    try {
      return this.isIdent() && this.type() && this.is('(');
    } finally {
      this.i = start;
      this.result.diagnostics.length = errors;
      this.result.types.length = types;
    }
  }

  /** A pattern at the cursor: Type name, or a record's parts, patterns themselves: Point(int x, var y). */
  pattern() {
    for (;;) {
      if (this.eat('final')) continue;
      if (this.is('@') && this.text(1) !== 'interface') this.annotation();
      else break;
    }
    if (!this.type()) {
      const at = this.afterPrevious();
      this.error(at, at, 'Type expected');
    } else if (this.is('(')) this.patternParts();
    else this.expectIdent();
  }

  patternParts() {
    this.expect('(');
    while (this.t && !this.is(')')) {
      const start = this.i;
      this.pattern();
      if (this.i === start || !this.eat(',')) break;
    }
    this.expect(')');
  }

  expressionStatement(): boolean | undefined {
    const start = this.i;
    this.expression();
    if (this.i === start) {
      const token = this.t;
      if (token) {
        this.error(token.start, token.end, 'Unexpected token');
        if (!this.is('}')) this.i++;
      }
      return undefined;
    }
    return this.isStatementExpression(start, this.i);
  }

  /** Java allows only assignments, ++/--, calls and object creation as statements. */
  isStatementExpression(from: number, to: number) {
    const last = this.tokens[to - 1]?.text;
    const first = this.tokens[from]?.text;
    if (this.result.assignments.some(({ target }) => target[0] === from))
      return true;
    // a + b.f(), -f(): the value of an operator, whatever stands at its ends.
    let nested = 0;
    for (let j = from; j < to; j++) {
      const text = this.tokens[j]!.text;
      if (['(', '[', '{'].includes(text)) nested++;
      else if ([')', ']', '}'].includes(text)) nested--;
      else if (nested === 0 && valueOperators.has(text)) return false;
    }
    if (first === '++' || first === '--' || last === '++' || last === '--')
      return true;
    if (first === 'new' || (first === 'switch' && last === '}')) return true;
    if (last === ')') {
      // A call: name(...) at the end of the chain, not just a parenthesized expression.
      let depth = 0;
      for (let j = to - 1; j >= from; j--) {
        const text = this.tokens[j]!.text;
        if (text === ')') depth++;
        else if (text === '(' && --depth === 0) {
          const before = this.tokens[j - 1];
          return (
            j > from &&
            (before?.kind === 'ident' ||
              before?.text === 'this' ||
              before?.text === 'super' ||
              before?.text === '>')
          );
        }
      }
    }
    if (last === '}') return first === 'new';
    return false;
  }

  // ------------------------------------------------------------------ expressions

  expression() {
    const start = this.i;
    this.ternary();
    if (this.i === start) return;
    const target: [number, number] = [start, this.i];
    // Once more only where the value is missing: x += += 2.
    for (;;) {
      const shift = this.shiftAt();
      const op = shift === '>>=' || shift === '>>>=' ? shift : this.text();
      if (!op || !(assignOps.has(op) || op === shift)) return;
      this.i += op === '>>=' ? 2 : op === '>>>=' ? 3 : 1;
      const valueStart = this.i;
      if (this.is('{')) this.arrayInitializer();
      else if (!this.value()) continue;
      this.result.assignments.push({
        target,
        value: [valueStart, this.i],
        operator: op,
      });
      return;
    }
  }

  /** The arrow that ends the case label being read: "case Integer i when ready -> 1" is no lambda. */
  labelArrow = -1;

  /** The arrow of the case label at the cursor, or -1 (case 1: …). */
  nextArrow() {
    let depth = 0;
    let conditionals = 0;
    for (let j = this.i; j < this.tokens.length; j++) {
      const text = this.tokens[j]!.text;
      if (text === '(' || text === '[' || text === '{') depth++;
      else if (text === ')' || text === ']' || text === '}') {
        if (depth-- === 0) return -1;
      } else if (depth > 0) continue;
      else if (text === '->') return j;
      else if (text === ';') return -1;
      else if (
        text === '?' &&
        !['>', ',', 'extends', 'super'].includes(this.tokens[j + 1]?.text ?? '')
      )
        conditionals++;
      else if (text === ':' && conditionals-- === 0) return -1;
    }
    return -1;
  }

  lambdaAhead(): boolean {
    if (this.isIdent() && this.text(1) === '->')
      return this.i + 1 !== this.labelArrow;
    if (!this.is('(')) return false;
    let depth = 0;
    for (let j = this.i; j < this.tokens.length; j++) {
      const text = this.tokens[j]!.text;
      if (text === '(') depth++;
      else if (text === ')' && --depth === 0)
        return this.tokens[j + 1]?.text === '->' && j + 1 !== this.labelArrow;
      else if (text === ';' || text === '{' || text === '}') return false;
    }
    return false;
  }

  lambda() {
    if (this.is('(')) {
      this.i++;
      while (this.t && !this.is(')')) {
        const start = this.i;
        this.modifiers();
        if (this.declarationAhead()) {
          this.type();
          this.i++;
        } else if (this.isIdent() || this.is('_')) {
          this.i++;
        }
        if (!this.eat(',') || this.i === start) break;
      }
      this.expect(')');
    } else {
      this.i++;
    }
    this.expect('->');
    if (this.is('{')) {
      const loops = this.loops;
      const breakable = this.breakable;
      const labels = this.labels;
      this.loops = 0;
      this.breakable = 0;
      this.labels = [];
      try {
        this.block();
      } finally {
        this.loops = loops;
        this.breakable = breakable;
        this.labels = labels;
      }
    } else if (!this.value("'{' expected")) {
      // i -> * 2: what follows is read as if the lambda were the first operand.
      for (let level = binaryLevels.length - 1; level >= 0; level--)
        this.operands(level);
    }
  }

  ternary() {
    if (this.lambdaAhead()) {
      this.lambda();
      return;
    }
    const start = this.i;
    this.binary(0);
    if (this.i === start || !this.eat('?')) return;
    if (this.branch() && this.expect(':')) this.branch();
  }

  /** What stands on one side of the ":" of a conditional; false when nothing does. */
  branch() {
    const start = this.i;
    this.ternary();
    if (this.i > start) return true;
    this.missing();
    return false;
  }

  binary(level: number) {
    if (level >= binaryLevels.length) {
      this.unary();
      return;
    }
    const start = this.i;
    this.binary(level + 1);
    // An operator with nothing before it begins no expression.
    if (this.i > start) this.operands(level);
  }

  /** The operators of a level and what is on the right of each. */
  operands(level: number) {
    const ops = binaryLevels[level]!;
    for (;;) {
      const shift = this.shiftAt();
      const op =
        shift && shift !== '>>=' && shift !== '>>>=' ? shift : this.text();
      if (!op || !ops.includes(op)) return;
      // ">" followed by "=" is ">=" already; ">>" handled by shiftAt.
      if (op === '>' && shift) return;
      this.i += op === '>>' ? 2 : op === '>>>' ? 3 : 1;
      if (op === 'instanceof') {
        this.eat('final');
        if (!this.type()) {
          const at = this.afterPrevious();
          this.error(at, at, 'Type expected');
        } else if (this.isIdent()) {
          this.i++;
        } else if (this.is('(')) {
          this.patternParts();
        }
        continue;
      }
      const start = this.i;
      this.binary(level + 1);
      // 3 * * 2: reading goes on with the next operator.
      if (this.i === start) this.missing();
    }
  }

  castAhead(): boolean {
    if (!this.is('(')) return false;
    const save = this.i;
    const errors = this.result.diagnostics.length;
    const types = this.result.types.length;
    try {
      this.i++;
      const primitive = primitives.has(this.text() ?? '');
      if (!this.type()) return false;
      while (this.eat('&')) this.type();
      if (!this.is(')')) return false;
      this.i++;
      const next = this.t;
      if (!next) return false;
      if (primitive) return !['+', '-'].includes(next.text) || true;
      return (
        next.kind === 'ident' ||
        next.kind === 'string' ||
        next.kind === 'number' ||
        next.kind === 'char' ||
        [
          '(',
          '!',
          '~',
          'this',
          'super',
          'new',
          'true',
          'false',
          'null',
          'switch',
        ].includes(next.text) ||
        this.lambdaAhead()
      );
    } finally {
      this.i = save;
      this.result.diagnostics.length = errors;
      this.result.types.length = types;
    }
  }

  unary() {
    if (this.is('+', '-', '++', '--', '!', '~')) {
      this.i++;
      const start = this.i;
      this.unary();
      if (this.i === start) {
        const at = this.afterPrevious();
        this.error(at, at, 'Expression expected');
      }
      return;
    }
    if (this.castAhead()) {
      this.i++;
      this.type();
      while (this.eat('&')) this.type();
      this.i++;
      if (this.lambdaAhead()) this.lambda();
      else this.unary();
      return;
    }
    this.postfix();
  }

  postfix() {
    const start = this.i;
    if (!this.primary()) return;
    for (;;) {
      if (this.is('.')) {
        this.i++;
        if (this.is('<')) this.typeArguments();
        if (this.isIdent()) {
          this.i++;
          if (this.is('(')) this.arguments();
          else if (this.is('<')) this.typeArgumentsBeforeReference();
        } else if (this.is('new')) {
          this.creator();
        } else if (this.is('this') || this.is('class') || this.is('super')) {
          this.i++;
          if (this.is('(')) this.arguments();
        } else {
          this.expectIdent();
          return;
        }
        continue;
      }
      if (this.is('[')) {
        const after = this.arrayTypeAhead();
        if (after) {
          this.i += after;
          continue;
        }
        this.i++;
        const from = this.i;
        // IntelliJ leaves the "]" of t[] for the statement: an unexpected token there.
        if (!this.value()) return;
        this.result.indexes.push([from, this.i]);
        this.expect(']');
        continue;
      }
      if (this.is('::')) {
        this.i++;
        if (this.is('<')) this.typeArguments();
        if (!this.eat('new') && !this.expectIdent()) return;
        continue;
      }
      if (this.is('++', '--')) {
        this.i++;
        continue;
      }
      break;
    }
    void start;
  }

  /** The brackets of String[]::new or String[][].class: how many tokens they take, or 0. */
  arrayTypeAhead() {
    let after = 0;
    while (this.text(after) === '[' && this.text(after + 1) === ']') after += 2;
    return this.text(after) === '::' ||
      (this.text(after) === '.' && this.text(after + 1) === 'class')
      ? after
      : 0;
  }

  /** Map.Entry<String, Integer>::getValue or …[]::new; any other "<" here compares. */
  typeArgumentsBeforeReference() {
    const save = this.i;
    const errors = this.result.diagnostics.length;
    const types = this.result.types.length;
    this.typeArguments();
    while (this.is('[') && this.text(1) === ']') this.i += 2;
    if (this.is('::')) return;
    this.i = save;
    this.result.diagnostics.length = errors;
    this.result.types.length = types;
  }

  arguments() {
    this.expect('(');
    if (this.eat(')')) return;
    for (;;) {
      const start = this.i;
      this.expression();
      if (this.i === start) {
        const at = this.afterPrevious();
        this.error(at, at, 'Expression expected');
        if (!this.is(',')) break;
      }
      if (!this.eat(',')) break;
    }
    if (!this.eat(')')) {
      // IntelliJ marks the token that stands where the list should go on.
      const token = this.t;
      if (token) this.error(token.start, token.end, "',' or ')' expected");
      else {
        const at = this.afterPrevious();
        this.error(at, at, "')' expected");
      }
    }
  }

  creator() {
    this.expect('new');
    if (this.is('<')) this.typeArguments();
    this.annotationsOnly();
    // Type without array dims.
    if (this.t && primitives.has(this.text()!)) {
      this.i++;
    } else if (this.isIdent()) {
      this.result.types.push(this.i);
      this.i++;
      if (this.is('<')) this.typeArguments(true);
      while (this.is('.') && this.isIdent(1)) {
        this.i += 2;
        if (this.is('<')) this.typeArguments(true);
      }
    } else {
      this.expectIdent();
      return;
    }
    if (this.is('[')) {
      let sized = false;
      while (this.is('[')) {
        this.i++;
        if (this.eat(']')) continue;
        sized = true;
        const from = this.i;
        if (this.value()) this.result.indexes.push([from, this.i]);
        this.expect(']');
      }
      if (!sized) {
        if (this.is('{')) this.arrayInitializer();
        else {
          const at = this.afterPrevious();
          this.error(at, at, 'Array initializer expected');
        }
      }
      return;
    }
    if (this.is('(')) this.arguments();
    else {
      const at = this.afterPrevious();
      this.error(at, at, "'(' or '[' expected");
      return;
    }
    if (this.is('{')) this.classBody('class');
  }

  /** A primary expression; false when none starts here. */
  primary(): boolean {
    const token = this.t;
    if (!token) return false;
    if (
      token.kind === 'number' ||
      token.kind === 'string' ||
      token.kind === 'char' ||
      ['true', 'false', 'null'].includes(token.text)
    ) {
      this.i++;
      return true;
    }
    if (token.text === 'this' || token.text === 'super') {
      this.i++;
      if (this.is('(')) this.arguments();
      return true;
    }
    if (token.text === 'new') {
      this.creator();
      return true;
    }
    if (token.text === '(') {
      this.i++;
      const start = this.i;
      this.expression();
      if (this.i === start) {
        const at = this.afterPrevious();
        this.error(at, at, 'Expression expected');
      }
      this.expect(')');
      return true;
    }
    if (token.text === 'switch') {
      this.switchConstruct(true);
      return true;
    }
    if (primitives.has(token.text) || token.text === 'void') {
      // int.class, int[].class, int[]::new
      this.i++;
      while (this.is('[') && this.text(1) === ']') this.i += 2;
      if (this.eat('.')) this.expect('class');
      else if (!this.is('::')) {
        const at = this.afterPrevious();
        this.error(token.start, token.end, 'Expression expected');
        void at;
      }
      return true;
    }
    if (token.kind === 'ident') {
      // Generic type before :: (List<String>::new) or array type before :: / .class.
      if (this.text(1) === '<') {
        const save = this.i;
        const errors = this.result.diagnostics.length;
        const types = this.result.types.length;
        this.i++;
        this.typeArguments();
        // List<?>[]::new
        while (this.is('[') && this.text(1) === ']') this.i += 2;
        if (this.is('::')) return true;
        this.i = save;
        this.result.diagnostics.length = errors;
        this.result.types.length = types;
      }
      const index = this.i++;
      if (this.is('[') && this.arrayTypeAhead()) return true;
      if (this.is('(')) {
        this.result.calls.push(index);
        this.arguments();
      } else {
        this.result.names.push(index);
      }
      return true;
    }
    if (token.text === '@') {
      // Annotation in an expression position: not valid, skip it.
      this.annotation();
      return this.primary();
    }
    return false;
  }
}

/** Syntax errors and the statements of a Java file. */
export function parseJava(source: string): ParseResult {
  return new Parser(source).parse();
}
