/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { classAt, localsAt, type ClassDecl, type FileModel } from './analyzer';
import { analysis, paramText } from './complete';
import {
  chainStart,
  inferChain,
  localType,
  resolveCall,
  signature,
  Universe,
  type InferContext,
} from './infer';
import { simpleName, simpleType, typeString } from './types';

/** Quick info on hover and go to declaration (Ctrl+click, Ctrl+B) within a file. */

type Symbol = {
  text: string;
  /** What tells it from another of its kind declared elsewhere; the text says it as seen from here. */
  id?: string;
} & (
  | { kind: 'local'; declaration: number }
  | { kind: 'field' | 'method' | 'class'; declaration?: number }
);

function identifierAt(model: FileModel, offset: number) {
  // The name itself, not the dot or bracket that ends where it begins.
  return model.tokens.findIndex(
    ({ start, end, kind }) =>
      kind === 'ident' && start <= offset && offset <= end,
  );
}

function ownClass(model: FileModel, name: string): ClassDecl | undefined {
  return model.classes.find(
    (cls) => cls.name === name || simpleName(cls.name) === simpleName(name),
  );
}

function symbolAt(
  source: string,
  offset: number,
  project: FileModel[],
): Symbol | undefined {
  const model = analysis(source);
  const index = identifierAt(model, offset);
  if (index < 0) return undefined;
  return symbolOf(model, index, new Universe(model, project));
}

/** What the name with this number among the file's tokens stands for. */
function symbolOf(
  model: FileModel,
  index: number,
  universe: Universe,
): Symbol | undefined {
  const tokens = model.tokens;
  const token = tokens[index]!;
  const ctx: InferContext = { model, universe, offset: token.start };
  const isCall = tokens[index + 1]?.text === '(';
  const qualified = tokens[index - 1]?.text === '.';
  // Declarations under the cursor.
  for (const cls of model.classes) {
    if (cls.nameStart === token.start) {
      return {
        kind: 'class',
        text: `${cls.kind} ${cls.qualified}`,
        declaration: cls.nameStart,
      };
    }
    const method = cls.declaredMethods.find(
      ({ nameStart, paramsOpen }) =>
        nameStart === token.start && paramsOpen >= 0,
    );
    if (method) {
      const text = method.isConstructor
        ? `${simpleName(cls.name)}(${method.params.map(paramText).join(', ')})`
        : `${typeString(method.returnType)} ${method.name}(${method.params.map(paramText).join(', ')})`;
      return {
        kind: 'method',
        text: `${simpleName(cls.name)}\n${text}`,
        declaration: method.nameStart,
      };
    }
    const field = cls.declaredFields.find(
      ({ nameStart }) => nameStart === token.start,
    );
    if (field)
      return {
        kind: 'field',
        text: `${simpleName(cls.name)}\n${typeString(field.type)} ${field.name}`,
        declaration: field.nameStart,
      };
  }
  if (!qualified) {
    const local =
      localsAt(model, token.start).find(({ name }) => name === token.text) ??
      model.locals.find(({ nameStart }) => nameStart === token.start);
    if (local && !isCall) {
      const type = localType(ctx, local);
      return {
        kind: 'local',
        text: `${type ? typeString(type) : 'var'} ${local.name}`,
        declaration: local.nameStart,
      };
    }
  }
  if (isCall) {
    const call = resolveCall(ctx, index);
    const method = call?.method;
    if (!method) return undefined;
    const own = ownClass(model, method.declaring.name)?.declaredMethods ?? [];
    // The very one that was called: another may have its name and as many parameters.
    const declared =
      own.find((candidate) => candidate === method.origin) ??
      own.find(
        (candidate) =>
          candidate.name === method.name &&
          candidate.params.length === method.params.length,
      );
    return {
      kind: 'method',
      id: `${method.declaring.qualified}.${signature(method.origin ?? method)}`,
      text: `${simpleName(method.declaring.qualified)}\n${method.isStatic ? 'static ' : ''}${typeString(method.returnType)} ${method.name}(${method.params.map(paramText).join(', ')})`,
      declaration: declared?.nameStart,
    };
  }
  // A field: qualified by an expression, or one of the enclosing classes'.
  let fieldOwner: string | undefined;
  let fieldType: string | undefined;
  let isStatic = false;
  if (qualified) {
    const qualifier = inferChain(ctx, chainStart(tokens, index - 1), index - 1);
    if (qualifier) {
      const field = universe
        .members(qualifier.type, token.start)
        .fields.find(({ name }) => name === token.text);
      if (field) {
        fieldOwner = field.declaring.name;
        fieldType = typeString(field.type);
        isStatic = field.isStatic;
      } else if (qualifier.kind === 'type') {
        const nested = universe.resolve(
          `${qualifier.info.name}.${token.text}`,
          token.start,
        );
        if (nested)
          return {
            kind: 'class',
            id: nested.qualified,
            text: `${nested.kind} ${nested.qualified}`,
            declaration: ownClass(model, nested.name)?.nameStart,
          };
      }
    }
  } else {
    for (
      let cls = classAt(model, token.start);
      cls && !fieldOwner;
      cls = cls.outer
    ) {
      const self = simpleType(
        cls.name,
        cls.typeParams.map(({ name }) => simpleType(name)),
      );
      const field = universe
        .members(self, token.start)
        .fields.find(({ name }) => name === token.text);
      if (field) {
        fieldOwner = field.declaring.name;
        fieldType = typeString(field.type);
        isStatic = field.isStatic;
      }
    }
  }
  if (fieldOwner && fieldType) {
    const declared = ownClass(model, fieldOwner)?.declaredFields.find(
      ({ name }) => name === token.text,
    );
    return {
      kind: 'field',
      id: `${fieldOwner}.${token.text}`,
      text: `${simpleName(fieldOwner)}\n${isStatic ? 'static ' : ''}${fieldType} ${token.text}`,
      declaration: declared?.nameStart,
    };
  }
  const info = universe.resolve(token.text, token.start);
  if (info) {
    const params = info.typeParams.length
      ? `<${info.typeParams.map(({ name }) => name).join(', ')}>`
      : '';
    return {
      kind: 'class',
      id: info.qualified,
      text: `${info.kind} ${info.qualified}${params}`,
      declaration: ownClass(model, info.name)?.nameStart,
    };
  }
  return undefined;
}

/** The hover text (Java code) for the identifier at offset. */
export function hoverAt(
  source: string,
  offset: number,
  project: FileModel[] = [],
) {
  return symbolAt(source, offset, project)?.text;
}

/** Where the identifier at offset is declared in this file. */
export function declarationAt(
  source: string,
  offset: number,
  project: FileModel[] = [],
) {
  const symbol = symbolAt(source, offset, project);
  if (symbol?.declaration === undefined) return undefined;
  const model = analysis(source);
  const token = model.tokens.find(({ start }) => start === symbol.declaration);
  return token ? { start: token.start, end: token.end } : undefined;
}

export type Use = { start: number; end: number; write: boolean };

/** Operators that change what stands before them. */
const assigns = /^(?:[-+*/%&|^]|<<|>>>?)?=$/;

/**
 * Every place in this file with the same variable, method or class as at offset, as IntelliJ marks
 * them around the caret. Nothing on a keyword, in a comment or in quotes; undefined for a name not
 * known (its other uses can then only be guessed by the word).
 */
export function usesAt(
  source: string,
  offset: number,
  project: FileModel[] = [],
): Use[] | undefined {
  const model = analysis(source);
  const { tokens } = model;
  const at = identifierAt(model, offset);
  if (at < 0) return [];
  const named = tokens[at]!.text;
  const universe = new Universe(model, project);
  const meant = (index: number) => {
    const token = tokens[index]!;
    if (tokens[index - 1]?.text === 'new') {
      const info = universe.resolve(named, token.start);
      if (info)
        return {
          kind: 'class' as const,
          id: info.qualified,
          text: info.qualified,
          declaration: ownClass(model, info.name)?.nameStart,
        };
    }
    return symbolOf(model, index, universe);
  };
  const symbol = meant(at);
  if (!symbol) return undefined;
  // A variable of a method cannot be used outside its block: no need to ask about the rest.
  const reach =
    symbol.kind === 'local'
      ? model.locals.find(({ nameStart }) => nameStart === symbol.declaration)
      : undefined;
  const uses: Use[] = [];
  tokens.forEach((token, index) => {
    if (token.kind !== 'ident' || token.text !== named) return;
    if (
      reach &&
      token.start !== reach.nameStart &&
      (token.start < reach.from || token.start > reach.to)
    )
      return;
    const before = tokens[index - 1]?.text;
    const after = tokens[index + 1]?.text ?? '';
    if (index !== at) {
      const other = meant(index);
      const same = other
        ? other.kind === symbol.kind &&
          (symbol.declaration === undefined
            ? other.declaration === undefined &&
              (other.id ?? other.text) === (symbol.id ?? symbol.text)
            : other.declaration === symbol.declaration)
        : // Named without their class: `case RED`, `this::add`.
          symbol.declaration !== undefined &&
          ((symbol.kind === 'field' && (before === 'case' || before === ',')) ||
            (symbol.kind === 'method' && before === '::'));
      if (!same) return;
    }
    uses.push({
      start: token.start,
      end: token.end,
      write:
        (symbol.kind === 'local' || symbol.kind === 'field') &&
        (assigns.test(after) ||
          [before, after].some((sign) => sign === '++' || sign === '--') ||
          // The variable of `for (x : list)`.
          (after === ':' && token.start === symbol.declaration)),
    });
  });
  return uses;
}
