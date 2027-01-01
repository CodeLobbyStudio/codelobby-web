/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
import type { Completion } from './complete';
import { oneOf, suggestNames } from './names';
import { elementType, isPrimitive, type JType } from './types';

/** IntelliJ's Java live templates and postfix templates, with the same names and expansions. */

export type TemplateVariable = {
  name: string;
  type?: JType;
  element?: JType;
  isList?: boolean;
  isIterable?: boolean;
  /** The simple names of the type and its supertypes (List, Collection, Iterable…). */
  supers?: Set<string>;
  /** A map's key and value types. */
  mapTypes?: [JType, JType];
  /** What an Iterator or Enumeration gives. */
  next?: JType;
};

export type TemplateScope = 'statement' | 'expression' | 'classBody';

export type TemplateEnv = {
  scope: TemplateScope;
  /** Visible variables, most recently declared first. */
  variables: TemplateVariable[];
  className?: string;
  methodName?: string;
  params: string[];
  /** Names already taken in scope (for i, j, k…). */
  taken: Set<string>;
  /** Right after an if statement (else-if). */
  afterIf?: boolean;
} & Writing;

/** How the code around lets a template be written. */
type Writing = {
  /** The template is the whole body of a lambda (x -> …): no ";", a statement goes in braces. */
  lambda?: boolean;
  /** A type as code there can write it (Map.Entry<…>), and the imports it needs. */
  write: (type: JType) => string;
  imports: (type: JType) => string[] | undefined;
};

/** A statement as the body of a lambda: a call loses its ";", what is no expression gets braces. */
function lambdaBody(insert: string) {
  const single = !insert.includes('\n');
  if (single && !/;(?:\$0)?$/.test(insert)) return insert;
  const declares = /^(?:(?:return|throw|assert)\b|\S+ \$\{\d:[^}]*\} = )/.test(
    insert,
  );
  if (single && !declares) return insert.replace(/;(\$0)?$/, '$1');
  return `{\n\t${insert.replace(/\n/g, '\n\t')}\n}`;
}

/** Escapes literal text for a snippet. */
export function esc(text: string) {
  return text.replace(/[\\$}]/g, '\\$&');
}

function indexName(taken: Set<string>) {
  return ['i', 'j', 'k', 'l', 'm', 'n'].find((name) => !taken.has(name)) ?? 'i';
}

function template(
  label: string,
  description: string,
  insert: string,
  group = 1.5,
): Completion {
  return {
    label,
    type: description,
    kind: 'template',
    insert,
    snippet: true,
    group,
    documentation: insert,
  };
}

function elementName(
  variable: TemplateVariable,
  element: JType,
  taken: Set<string>,
) {
  const fromName = oneOf(variable.name);
  const name =
    fromName && fromName !== variable.name
      ? fromName
      : (suggestNames(element, taken)[0] ?? 'item');
  return taken.has(name) ? name + '1' : name;
}

export function liveTemplates(env: TemplateEnv): Completion[] {
  const items: Completion[] = [];
  const add = (
    label: string,
    description: string,
    insert: string,
    imports?: string[],
  ) =>
    items.push({
      ...template(label, description, env.lambda ? lambdaBody(insert) : insert),
      imports,
    });
  if (env.scope === 'classBody') {
    // IntelliJ's declaration templates (Java.xml: JAVA_DECLARATION and the class-level main).
    const main = 'public static void main(String[] args) {\n\t$0\n}';
    add('psvm', 'main() method declaration', main);
    add('main', 'main() method declaration', main);
    add('psf', 'public static final', 'public static final ');
    add('psfi', 'public static final int', 'public static final int ');
    add('psfs', 'public static final String', 'public static final String ');
    add('prsf', 'private static final', 'private static final ');
    add('St', 'String', 'String ');
    add(
      'geti',
      'Inserts singleton method getInstance',
      `public static ${esc(env.className ?? 'Instance')} getInstance() {\n\treturn \${1};\n}$0`,
    );
    return items;
  }
  const index = indexName(env.taken);
  const first = (test: (variable: TemplateVariable) => boolean) =>
    env.variables.find(test);
  const has = (name: string) => (variable: TemplateVariable) =>
    !!variable.supers?.has(name);
  const holder = (variable: TemplateVariable | undefined, fallback = '') =>
    `\${1:${esc(variable?.name ?? fallback)}}`;
  const needs = (type: JType | undefined) => type && env.imports(type);
  const array = first(({ type }) => !!type && type.dims > 0);
  {
    // JAVA_EXPRESSION (also where a statement starts): lst and toar.
    add(
      'lst',
      'Fetches last element of an array',
      `${holder(array)}[${holder(array)}.length - 1]`,
    );
    const collection = first(has('Collection'));
    // An array is made of a class without its arguments: new Map.Entry[0].
    const component = collection?.element
      ? esc(env.write({ ...collection.element, args: [] }))
      : 'Object';
    add(
      'toar',
      'Stores elements of java.util.Collection into array',
      `${holder(collection)}.toArray(new \${2:${component}}[0])$0`,
    );
    if (env.scope === 'expression') return items;
  }
  // JAVA_STATEMENT.
  add('sout', 'Prints a string to System.out', 'System.out.println($0);');
  add('serr', 'Prints a string to System.err', 'System.err.println($0);');
  add(
    'souf',
    'Prints a formatted string to System.out',
    'System.out.printf("$0");',
  );
  add('St', 'String', 'String ');
  add('thr', 'throw new', 'throw new $0');
  add(
    'fori',
    'Create iteration loop',
    `for (int \${1:${index}} = 0; \${1:${index}} < \${2}; \${1:${index}}++) {\n\t$0\n}`,
  );
  const last = env.variables[0];
  add(
    'soutv',
    'Prints a value to System.out',
    `System.out.println("\${1:${esc(last?.name ?? '')}} = " + \${1:${esc(last?.name ?? '')}});$0`,
  );
  add(
    'soutm',
    'Prints current class and method names to System.out',
    `System.out.println("${esc(env.className ?? '')}.${esc(env.methodName ?? '')}");$0`,
  );
  const isArrayParam = (name: string) =>
    !!env.variables.find((variable) => variable.name === name)?.type?.dims;
  const params = env.params
    .map(
      (name, i) =>
        `${i ? '", ' : '"'}${name} = " + ${isArrayParam(name) ? `Arrays.toString(${name})` : name}`,
    )
    .join(' + ');
  add(
    'soutp',
    'Prints method parameter names and values to System.out',
    `System.out.println(${esc(params)});$0`,
    env.params.some(isArrayParam) ? ['java.util.Arrays'] : undefined,
  );
  // Loops over what is in scope (the most recently declared fitting variable first).
  const iterable = first(
    ({ element, isIterable }) => !!element && !!isIterable,
  );
  const iterableElement = iterable?.element
    ? esc(env.write(iterable.element))
    : 'Object';
  const iterableName = iterable?.element
    ? esc(elementName(iterable, iterable.element, env.taken))
    : 'o';
  add(
    'iter',
    'Iterate Iterable or array',
    `for (${iterableElement} \${2:${iterableName}} : ${holder(iterable)}) {\n\t$0\n}`,
    needs(iterable?.element),
  );
  add(
    'I',
    'Iterate Iterable or array',
    `for (${iterableElement} \${2:${iterableName}} : ${holder(iterable)}) {\n\t$0\n}`,
    needs(iterable?.element),
  );
  const arrayElement = array?.type ? elementType(array.type) : undefined;
  const arrayType = arrayElement ? esc(env.write(arrayElement)) : 'Object';
  const arrayName =
    array && arrayElement
      ? esc(elementName(array, arrayElement, env.taken))
      : 'o';
  add(
    'itar',
    'Iterate elements of array',
    `for (int ${index} = 0; ${index} < ${holder(array)}.length; ${index}++) {\n\t${arrayType} \${2:${arrayName}} = ${holder(array)}[${index}];\n\t$0\n}`,
    needs(arrayElement),
  );
  add(
    'ritar',
    'Iterate elements of array in reverse order',
    `for (int ${index} = ${holder(array)}.length - 1; ${index} >= 0; ${index}--) {\n\t${arrayType} \${2:${arrayName}} = ${holder(array)}[${index}];\n\t$0\n}`,
    needs(arrayElement),
  );
  const list = first(has('List'));
  const listType = list?.element ? esc(env.write(list.element)) : 'Object';
  const listName = list?.element
    ? esc(suggestNames(list.element, new Set([...env.taken, index]))[0] ?? 'o')
    : 'o';
  add(
    'itli',
    'Iterate elements of java.util.List',
    `for (int ${index} = 0; ${index} < ${holder(list)}.size(); ${index}++) {\n\t${listType} \${2:${listName}} =  ${holder(list)}.get(${index});\n\t$0\n}`,
    needs(list?.element),
  );
  const collection = first(has('Collection'));
  const collectionType = collection?.element
    ? esc(env.write(collection.element))
    : 'Object';
  add(
    'itco',
    'Iterate elements of java.util.Collection',
    `for (Iterator<${collectionType}> \${2:iterator} = ${holder(collection, 'collection')}.iterator(); \${2:iterator}.hasNext(); ) {\n\t${collectionType} \${3:next} =  \${2:iterator}.next();\n\t$0\n}`,
    ['java.util.Iterator', ...(needs(collection?.element) ?? [])],
  );
  const iterator = first(has('Iterator'));
  const iteratorType = iterator?.next
    ? esc(env.write(iterator.next))
    : 'Object';
  add(
    'itit',
    'Iterate java.util.Iterator',
    `while (${holder(iterator, 'iterator')}.hasNext()) {\n\t${iteratorType} \${2:next} =  ${holder(iterator, 'iterator')}.next();\n\t$0\n}`,
    needs(iterator?.next),
  );
  const enumeration = first(has('Enumeration'));
  const enumerationType = enumeration?.next
    ? esc(env.write(enumeration.next))
    : 'Object';
  add(
    'iten',
    'Iterate java.util.Enumeration',
    `while (${holder(enumeration, 'enumeration')}.hasMoreElements()) {\n\t${enumerationType} \${2:nextElement} =  ${holder(enumeration, 'enumeration')}.nextElement();\n\t$0\n}`,
    needs(enumeration?.next),
  );
  const map = first(({ mapTypes }) => !!mapTypes);
  const [key, value] = map?.mapTypes ?? [undefined, undefined];
  const keyType = key ? esc(env.write(key)) : 'Object';
  const valueType = value ? esc(env.write(value)) : 'Object';
  const entryName =
    key && value
      ? esc(
          suggestNames(
            { name: 'Map.Entry', args: [key, value], dims: 0 },
            env.taken,
          )[0] ?? 'entry',
        )
      : 'entry';
  add(
    'itm',
    'Iterate keys and values of java.util.Map',
    `for (Map.Entry<${keyType}, ${valueType}> \${2:${entryName}} : ${holder(map)}.entrySet()) {\n\t${keyType} \${3:key} = \${2:${entryName}}.getKey();\n\t${valueType} \${4:value} = \${2:${entryName}}.getValue();\n\t$0\n}`,
    [
      'java.util.Map',
      ...(map?.mapTypes?.flatMap((type) => needs(type) ?? []) ?? []),
    ],
  );
  const text = first(
    ({ type }) => !!type && type.dims === 0 && type.name === 'String',
  );
  add(
    'ittok',
    'Iterate tokens from String',
    `for (StringTokenizer \${2:stringTokenizer} = new StringTokenizer(${holder(text)}); \${2:stringTokenizer}.hasMoreTokens(); ) {\n\tString \${3:s} = \${2:stringTokenizer}.nextToken();\n\t$0\n}`,
    ['java.util.StringTokenizer'],
  );
  const reference = first(({ type }) => !type || !isPrimitive(type));
  const referenceType = reference?.type
    ? esc(env.write(reference.type))
    : 'Object';
  const referenceName = reference?.type
    ? esc(suggestNames(reference.type, env.taken)[0] ?? 'o')
    : 'o';
  add(
    'inst',
    'Checks object type with instanceof and down-casts it',
    `if (${holder(reference)} instanceof \${2:${referenceType}}) {\n\t\${2:${referenceType}} \${3:${referenceName}} = (\${2:${referenceType}}) ${holder(reference)};\n\t$0\n}`,
  );
  add(
    'ifn',
    "Inserts 'if null' statement",
    `if (${holder(reference)} == null) {\n\t$0\n}`,
  );
  add(
    'inn',
    "Inserts 'if not null' statement",
    `if (${holder(reference)} != null) {\n\t$0\n}`,
  );
  add(
    'lazy',
    'Performs lazy initialization',
    `if (${holder(reference)} == null) {\n\t${holder(reference)} = new \${2:${referenceType}}($0);\n}`,
  );
  const numeric = first(
    ({ type }) => !!type && isPrimitive(type) && type.name !== 'boolean',
  );
  add(
    'mn',
    'Sets lesser value to a variable',
    `${holder(numeric)} = Math.min(${holder(numeric)}, $0);`,
  );
  add(
    'mx',
    'Sets greater value to a variable',
    `${holder(numeric)} = Math.max(${holder(numeric)}, $0);`,
  );
  add(
    'C',
    'Surround with Callable',
    'Callable<${1:Object}> callable = new Callable<${1:Object}>() {\n\tpublic ${1:Object} call() throws Exception {\n\t\t$0\n\t}\n};',
    ['java.util.concurrent.Callable'],
  );
  const lock = first(has('ReadWriteLock'));
  add(
    'RL',
    'Surround with ReadWriteLock.readLock',
    `${holder(lock)}.readLock().lock();\ntry {\n\t$0\n} finally {\n\t${holder(lock)}.readLock().unlock();\n}`,
  );
  add(
    'WL',
    'Surround with ReadWriteLock.writeLock',
    `${holder(lock)}.writeLock().lock();\ntry {\n\t$0\n} finally {\n\t${holder(lock)}.writeLock().unlock();\n}`,
  );
  if (env.afterIf)
    add('else-if', 'Add else-if branch', 'else if (${1}) {\n\t$0\n}');
  return items;
}

export type PostfixTarget = {
  /** The expression's text, as written. */
  text: string;
  type?: JType;
  /** The qualifier names a type (Foo.new). */
  isType: boolean;
  /** The expression starts a statement, so statement templates apply. */
  statement: boolean;
  /** For .for: what iterating yields; .fori on collections uses size(). */
  element?: JType;
  isCollection: boolean;
  /** A List (indexed loops: fori, forr). */
  isList?: boolean;
  /** An AutoCloseable (twr). */
  isAutoCloseable?: boolean;
  /** A class name whose class new can create (.new). */
  instantiable?: boolean;
  /** A generic class (.new writes the diamond). */
  generic?: boolean;
  /** A name the expression suggests (nums → nums1, text.isEmpty() → empty). */
  expressionName?: string;
  /** The value cannot be null (.opt writes Optional.of instead of ofNullable). */
  notNull?: boolean;
  isThrowable: boolean;
  variableName?: string;
  taken: Set<string>;
} & Writing;

function postfix(
  label: string,
  description: string,
  insert: string,
  imports?: string[],
): Completion {
  return {
    label,
    type: description,
    kind: 'postfix',
    insert,
    snippet: true,
    group: 6,
    imports,
  };
}

export function postfixTemplates(target: PostfixTarget): Completion[] {
  const items: Completion[] = [];
  const expr = esc(target.text);
  const type = target.type;
  // IntelliJ describes each postfix template with the same example text whatever the
  // expression ("for (T item : expr)").
  const add = (
    label: string,
    description: string,
    insert: string,
    imports?: string[],
  ) =>
    items.push(
      postfix(
        label,
        description,
        target.lambda ? lambdaBody(insert) : insert,
        imports,
      ),
    );
  if (target.isType) {
    add('lambda', '() -> expr', `() -> ${expr}`);
    if (target.instantiable)
      add('new', 'new T()', `new ${expr}${target.generic ? '<>' : ''}($0)`);
    return items;
  }
  const isBoolean =
    type?.dims === 0 && (type.name === 'boolean' || type.name === 'Boolean');
  const isNumber =
    type?.dims === 0 &&
    [
      'int',
      'long',
      'short',
      'byte',
      'Integer',
      'Long',
      'Short',
      'Byte',
    ].includes(type.name);
  const isReference = !type || !isPrimitive(type);
  const isArray = !!type && type.dims > 0;
  const index = indexName(target.taken);
  const typeText = type ? esc(target.write(type)) : 'Object';
  const typeImports = type && target.imports(type);
  const names = type ? suggestNames(type, target.taken) : ['value'];
  const name = esc(target.expressionName ?? names[0] ?? 'value');
  if (target.statement) {
    if (target.element) {
      const one = target.variableName ? oneOf(target.variableName) : undefined;
      const item =
        one && !target.taken.has(one)
          ? one
          : (suggestNames(target.element, target.taken)[0] ?? 'item');
      const loop = `for (${esc(target.write(target.element))} \${1:${esc(item)}} : ${expr}) {\n\t$0\n}`;
      const imports = target.imports(target.element);
      add('for', 'for (T item : expr)', loop, imports);
      add('iter', 'for (T item : expr)', loop, imports);
    }
    // Index loops: arrays, lists and whole numbers.
    const bound = isArray
      ? `${expr}.length`
      : target.isList
        ? `${expr}.size()`
        : isNumber
          ? expr
          : undefined;
    if (bound) {
      add(
        'fori',
        'for (int i = 0; i < expr.length; i++)',
        `for (int \${1:${index}} = 0; \${1:${index}} < ${bound}; \${1:${index}}++) {\n\t$0\n}`,
      );
      // A number counts down from itself: for (int i = count; i > 0; i--).
      add(
        'forr',
        'for (int i = expr.length-1; i >= 0; i--)',
        isNumber
          ? `for (int \${1:${index}} = ${bound}; \${1:${index}} > 0; \${1:${index}}--) {\n\t$0\n}`
          : `for (int \${1:${index}} = ${bound} - 1; \${1:${index}} >= 0; \${1:${index}}--) {\n\t$0\n}`,
      );
    }
    if (type?.name !== 'void') {
      add(
        'var',
        'T name = expr',
        `${typeText} \${1:${name}} = ${expr};$0`,
        typeImports,
      );
      add(
        'castvar',
        'T name = (T)expr',
        `\${1:${typeText}} \${2:${name}} = (\${1:${typeText}}) ${expr};$0`,
        typeImports,
      );
      add('field', 'myField = expr', `\${1:${name}} = ${expr};$0`);
    }
    if (isBoolean) {
      add('if', 'if (expr)', `if (${expr}) {\n\t$0\n}`);
      add('else', 'if (!expr)', `if (!${expr}) {\n\t$0\n}`);
      add('while', 'while (expr)', `while (${expr}) {\n\t$0\n}`);
      add('assert', 'assert expr', `assert ${expr};$0`);
    }
    if (isReference) {
      add('null', 'if (expr == null)', `if (${expr} == null) {\n\t$0\n}`);
      add('nn', 'if (expr != null)', `if (${expr} != null) {\n\t$0\n}`);
      add('notnull', 'if (expr != null)', `if (${expr} != null) {\n\t$0\n}`);
      add(
        'synchronized',
        'synchronized (expr)',
        `synchronized (${expr}) {\n\t$0\n}`,
      );
    }
    add('sout', 'System.out.println(expr)', `System.out.println(${expr});$0`);
    add(
      'soutv',
      'System.out.println(expr)',
      `System.out.println("${esc(target.text.replace(/"/g, '\\"'))} = " + ${expr});$0`,
    );
    add(
      'souf',
      'System.out.printf("", expr)',
      `System.out.printf("$0", ${expr});`,
    );
    add('serr', 'System.err.println(expr)', `System.err.println(${expr});$0`);
    add('return', 'return expr', `return ${expr};$0`);
    if (!isArray) add('switch', 'switch(expr)', `switch (${expr}) {\n\t$0\n}`);
    add(
      'try',
      'try { exp } catch(Exception e)',
      `try {\n\t${expr}$0\n} catch (\${1:Exception} e) {\n\tthrow new RuntimeException(e);\n}`,
    );
    if (target.isAutoCloseable)
      add(
        'twr',
        'try (Type t = expr) {}',
        `try (${typeText} \${1:${name}} = ${expr}) {\n\t$0\n}`,
        typeImports,
      );
    if (target.isThrowable) add('throw', 'throw expr', `throw ${expr};$0`);
    if (target.isCollection) {
      add('toList', 'new ArrayList<>(exp)', `new ArrayList<>(${expr})`, [
        'java.util.ArrayList',
      ]);
      add('toSet', 'new HashSet<>(exp)', `new HashSet<>(${expr})`, [
        'java.util.HashSet',
      ]);
    }
  }
  if (isBoolean) add('not', '!expr', `!${expr}`);
  add('par', '(expr)', `(${expr})`);
  add('cast', '((SomeType) expr)', `((\${1:Object}) ${expr})$0`);
  add('arg', 'functionCall(expr)', `$1(${expr})$0`);
  add('lambda', '() -> expr', `() -> ${expr}`);
  // A primitive goes to its own Optional; a value written directly is not null.
  const optional =
    type?.dims === 0 && ['int', 'long', 'double'].includes(type.name)
      ? `Optional${type.name[0]!.toUpperCase()}${type.name.slice(1)}`
      : 'Optional';
  const nullable = isReference && !target.notNull;
  add(
    'opt',
    'Optional.ofNullable(expr)',
    `${optional}.${nullable ? 'ofNullable' : 'of'}(${expr})`,
    [`java.util.${optional}`],
  );
  if (isReference) {
    add(
      'inst',
      'expr instanceof Type ? ((Type) expr). : null',
      `${expr} instanceof \${1:Object} ? ((\${1:Object}) ${expr}).$0 : null`,
    );
    add(
      'instanceof',
      'expr instanceof Type ? ((Type) expr). : null',
      `${expr} instanceof \${1:Object} ? ((\${1:Object}) ${expr}).$0 : null`,
    );
    add(
      'reqnonnull',
      'Objects.requireNonNull(expr)',
      `Objects.requireNonNull(${expr})`,
      ['java.util.Objects'],
    );
  }
  if (isArray)
    add('stream', 'Arrays.stream(expr)', `Arrays.stream(${expr})`, [
      'java.util.Arrays',
    ]);
  if (type?.dims === 0 && type.name === 'String')
    add('format', 'String.format(expr, args)', `String.format(${expr}, $0)`);
  return items;
}
