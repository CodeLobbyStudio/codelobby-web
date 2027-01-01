/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import { localsAt, typeParamsAt, type FileModel } from './analyzer';
import { analysis, importEditFor, type TextEdit } from './complete';
import { jdkClass } from './jdk';
import { jdkNames } from './jdkData';
import { Universe } from './infer';
import { simpleName } from './types';

/**
 * JDK classes used without an import: IntelliJ's "Cannot resolve symbol" with the
 * Alt+Enter fix that adds the import.
 */

export type MissingImport = {
  start: number;
  end: number;
  name: string;
  qualified: string;
  edit: TextEdit;
};

function qualifiedName(name: string): string | undefined {
  const info = jdkClass(name);
  if (info && simpleName(info.name) === name && !info.name.includes('.'))
    return info.qualified;
  return jdkNames.find(
    ([qualified]) =>
      simpleName(qualified) === name &&
      qualified.split('.').filter((part) => /^[A-Z]/.test(part)).length === 1,
  )?.[0];
}

export function missingImports(
  source: string,
  project: FileModel[] = [],
): MissingImport[] {
  const model = analysis(source);
  const universe = new Universe(model, project);
  const own = new Map(
    universe.ownClasses().map((cls) => [simpleName(cls.name), cls]),
  );
  /** A class of the project in another package, which an import would make known here. */
  const elsewhere = (name: string, at: number) => {
    if (universe.seen(name, at)) return undefined;
    // import static model.Lista.Wezel (or .*): a nested class may come this way too.
    if (
      model.imports.some(
        ({ isStatic, isWildcard, name: full }) =>
          isStatic && (isWildcard || simpleName(full) === name),
      )
    )
      return undefined;
    return universe
      .ownClasses()
      .find(({ name: full, pkg }) => full === name && !!pkg)?.qualified;
  };
  const imported = model.imports.filter(({ isStatic }) => !isStatic);
  const found: MissingImport[] = [];
  const decided = new Map<string, string | undefined>();
  const importStart = model.imports.at(-1)?.end ?? model.packageEnd ?? 0;
  model.tokens.forEach((token, index) => {
    if (
      token.kind !== 'ident' ||
      !/^[A-Z]/.test(token.text) ||
      token.start < importStart
    )
      return;
    const previous = model.tokens[index - 1]?.text;
    if (previous === '.' || previous === '@') return;
    const mine = own.has(token.text);
    if (!mine && !decided.has(token.text)) {
      const qualified = qualifiedName(token.text);
      const pkg = qualified?.slice(0, qualified.lastIndexOf('.'));
      const visible =
        !qualified ||
        pkg === 'java.lang' ||
        pkg === (model.packageName ?? '') ||
        imported.some(({ name, isWildcard }) =>
          isWildcard
            ? name === pkg
            : name === qualified || simpleName(name) === token.text,
        );
      decided.set(token.text, visible ? undefined : qualified);
    }
    const qualified = mine
      ? elsewhere(token.text, token.start)
      : decided.get(token.text);
    if (!qualified) return;
    // A variable or field with a class-like name is not a type.
    if (localsAt(model, token.start).some(({ name }) => name === token.text))
      return;
    if (typeParamsAt(model, token.start).includes(token.text)) return;
    if (
      model.classes.some(({ declaredFields }) =>
        declaredFields.some(({ name }) => name === token.text),
      )
    )
      return;
    const edit = importEditFor(model, qualified);
    if (edit)
      found.push({
        start: token.start,
        end: token.end,
        name: token.text,
        qualified,
        edit,
      });
  });
  return found;
}
