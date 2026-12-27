import { parser } from '@lezer/java';
import {
  caseCalls,
  caseIdPattern,
  designedClass,
  isJavaValueType,
  type JavaSuites,
} from './javaTaskConfig';
import { hasExampleCase } from './javaTestClass';
import type { JavaMethod, JavaSuite, TaskFile } from './lobbyApi';

type SyntaxNode = ReturnType<typeof parser.parse>['topNode'];
type MethodSource = {
  definition: JavaMethod;
  /** Parameter names in declaration order; kept apart from the API's JavaMethod. */
  parameterNames: string[];
  /** The types as the code writes them, with what a collection holds ("List<Integer>"). */
  written: { parameterTypes: string[]; returnType: string };
  node: SyntaxNode;
  content: string;
  /** A public static method of a public class: what a task has when it is written our own way. */
  usual: boolean;
  /** Its class is called as its file is. */
  ofItsFile: boolean;
  /** Whether its class is public: only next to such a one is „usual” a choice. */
  open: boolean;
  /** Types inside its class: there they stand before those of the same name beside it. */
  nested: string[];
  /** Not static, and its class can only be made with arguments, which no test gives. */
  needsArguments: boolean;
  /** Names that stand for any type („<T>”), of the method and of its class. */
  typeVariables: string[];
};
type SuiteMetadata = Omit<JavaSuite, 'method'> & {
  /**
   * The tests call a whole class by its methods' names (Cases.calls): the texts among which its name is.
   * „spelled”: every such call has the names written out in it.
   */
  calls?: { inCall: string[]; inFile: string[]; spelled: boolean };
  /** How many arguments the cases give, each number once. */
  given: number[];
  /** Some case gives one argument that may be a row with all of them („tests.equal(id, wyniki[i], dane[i])”). */
  rows: boolean;
};

const knownTypes = new Set([
  'PrimitiveType',
  'TypeName',
  'ScopedTypeName',
  'GenericType',
  'ArrayType',
  'AnnotatedType',
  'void',
]);
const declarations = [
  'ClassDeclaration',
  'RecordDeclaration',
  'EnumDeclaration',
];
/** What a class's members stand in; an enum's come after its constants. */
const owners = ['ClassBody', 'RecordBody', 'EnumBody'];

function bodyOf(type: SyntaxNode) {
  const body = owners.map((owner) => type.getChild(owner)).find(Boolean);
  return body?.getChild('EnumBodyDeclarations') ?? body;
}

function text(content: string, node: SyntaxNode) {
  return content.slice(node.from, node.to);
}

function childType(node: SyntaxNode) {
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (knownTypes.has(child.name)) return child;
  }
  return null;
}

function javaType(content: string, node: SyntaxNode | null): string {
  if (!node) return '';
  if (node.name === 'GenericType' || node.name === 'AnnotatedType') {
    return javaType(content, childType(node));
  }
  if (node.name === 'ArrayType') {
    return (
      javaType(content, childType(node)) +
      '[]'.repeat(node.getChildren('Dimension').length)
    );
  }
  return text(content, node)
    .replace(/\s/g, '')
    .replace(/^java\.(?:lang|util)\./, '');
}

/**
 * The code with every text that is not closed put out with spaces of the same length: the grammar would look
 * for its end again from each sign in it, which takes minutes in a long one.
 */
function withoutOpenTexts(content: string) {
  return content.replace(
    /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""[\s\S]*?(?:"""|$)|"(?:[^"\\\n]|\\.)*("?)|'(?:[^'\\\n]|\\.)*('?)/g,
    (found, double?: string, single?: string) =>
      double === '' || single === '' ? ' '.repeat(found.length) : found,
  );
}

/**
 * The code with every type inside a type ("Map<String, List<Integer>>") put out with spaces of
 * the same length. The grammar reads their closing ">>" as one sign and takes what follows for
 * a part of the type: whole parameters went missing. The places in the code stay the same.
 */
function withoutNestedTypes(source: string) {
  const content = withoutOpenTexts(source);
  if (!content.includes('>>')) return content;
  let result = content;
  const starts = /[\w$]\s*</g;
  for (let match = starts.exec(content); match; match = starts.exec(content)) {
    const from = starts.lastIndex - 1;
    let depth = 0;
    let nested = false;
    let to = from;
    // No type is as long as that, and each "<" of a file would be looked at to its end.
    const end = Math.min(content.length, from + 300);
    for (; to < end; to++) {
      const char = content[to];
      if (char === '<') depth++;
      else if (char === '>') {
        if (depth > 1 && content[to + 1] === '>') nested = true;
        if (--depth === 0) break;
      } else if (!/[\w$.,?&@[\]\s]/.test(char)) break;
    }
    // Not a type (a comparison, a text): left as it is.
    if (depth || !nested) continue;
    result =
      result.slice(0, from) +
      content.slice(from, to + 1).replace(/\S/g, ' ') +
      result.slice(to + 1);
    starts.lastIndex = to + 1;
  }
  return result;
}

/** A type as the code writes it, tidied: no annotations, no "java.util.", even spaces. */
function writtenType(source: string) {
  return source
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ')
    .replace(/@[\w$.]+(?:\s*\([^)]*\))?/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\bjava\.(?:lang|util)\.(?=[A-Z])/g, '')
    .replace(/\s*([<>[\].])\s*/g, '$1')
    .replace(/\s*,\s*/g, ', ')
    .replace(/>(?=[\w$?])/g, '> ')
    .replace(/\.{3}$/, '[]')
    .trim();
}

/**
 * What stands between the sharp brackets right after a class's name or a method's modifiers. Read from the
 * code itself: the grammar never sees those with another type inside (withoutNestedTypes).
 */
function typeVariables(content: string, after: number) {
  let at = after;
  while (/\s/.test(content[at] ?? '')) at++;
  const names: string[] = [];
  if (content[at] !== '<') return names;
  let depth = 0;
  for (; at < content.length; at++) {
    const char = content[at]!;
    if (char === '<') depth++;
    if (char === '>' && --depth === 0) break;
    // Its name comes first, before what it extends.
    if (depth === 1 && (char === '<' || char === ',')) {
      const name = /^[\s]*([\p{L}_$][\p{L}\p{N}_$]*)/u.exec(
        content.slice(at + 1, at + 200),
      );
      if (name) names.push(name[1]!);
    }
  }
  return names;
}

/** Of a constructor, or of a record, whose parts are its constructor's parameters. */
function hasParameters(node: SyntaxNode) {
  if (node.getChild('RecordHeader')?.getChild('RecordComponent')) return true;
  const parameters = node.getChild('FormalParameters');
  return (
    !!parameters?.getChild('FormalParameter') ||
    !!parameters?.getChild('SpreadParameter')
  );
}

const parsedFiles = new WeakMap<TaskFile, MethodSource[]>();

function methodsIn(file: TaskFile) {
  const previous = parsedFiles.get(file);
  if (previous) return previous;
  const content = file.content;
  const program = parser.parse(withoutNestedTypes(content)).topNode;
  const packageNode = program.getChild('PackageDeclaration');
  const packageName =
    packageNode?.getChild('ScopedIdentifier') ??
    packageNode?.getChild('Identifier');
  const namespace =
    packageName && text(content, packageName).replace(/\s/g, '');
  const methods: MethodSource[] = [];
  for (const kind of declarations) {
    for (const type of program.getChildren(kind)) {
      const open = !!type.getChild('Modifiers')?.getChild('public');
      const name = type.getChild('Definition');
      if (!name) continue;
      const ofItsFile = ('/' + file.path).endsWith(
        '/' + text(content, name) + '.java',
      );
      const className = [namespace, text(content, name)]
        .filter(Boolean)
        .join('.');
      const body = bodyOf(type);
      const nested = [...declarations, 'InterfaceDeclaration'].flatMap((kind) =>
        (body?.getChildren(kind) ?? []).flatMap((inside) => {
          const name =
            inside.getChild('Definition') ?? inside.getChild('Identifier');
          return name ? [text(content, name)] : [];
        }),
      );
      const constructors = body?.getChildren('ConstructorDeclaration') ?? [];
      const needsArguments =
        kind === 'EnumDeclaration' ||
        ((constructors.length > 0 || hasParameters(type)) &&
          !constructors.some((constructor) => !hasParameters(constructor)));
      for (const node of body?.getChildren('MethodDeclaration') ?? []) {
        const modifiers = node.getChild('Modifiers');
        const method = node.getChild('Definition');
        const parameters = node.getChild('FormalParameters');
        if (!modifiers?.getChild('public') || !method || !parameters) continue;
        const parameterTypes: string[] = [];
        const parameterNames: string[] = [];
        const writtenTypes: string[] = [];
        const written = (owner: SyntaxNode, name?: SyntaxNode | null) => {
          const type = childType(owner);
          if (!type || !name) return '';
          return (
            writtenType(content.slice(type.from, name.from)) +
            '[]'.repeat(owner.getChildren('Dimension').length)
          );
        };
        for (
          let parameter = parameters.firstChild;
          parameter;
          parameter = parameter.nextSibling
        ) {
          if (
            parameter.name !== 'FormalParameter' &&
            parameter.name !== 'SpreadParameter'
          )
            continue;
          const arrayDepth =
            parameter.getChildren('Dimension').length +
            Number(parameter.name === 'SpreadParameter');
          parameterTypes.push(
            javaType(content, childType(parameter)) + '[]'.repeat(arrayDepth),
          );
          const name =
            parameter.getChild('Definition') ??
            parameter.getChild('VariableDeclarator')?.getChild('Definition');
          parameterNames.push(name ? text(content, name) : '');
          writtenTypes.push(
            written(parameter, name) ||
              parameterTypes[parameterTypes.length - 1]!,
          );
        }
        const returnType =
          javaType(content, childType(node)) +
          '[]'.repeat(node.getChildren('Dimension').length);
        methods.push({
          content,
          node,
          usual: open && !!modifiers.getChild('static'),
          ofItsFile,
          open,
          nested,
          needsArguments: needsArguments && !modifiers.getChild('static'),
          typeVariables: [
            ...typeVariables(content, name.to),
            ...typeVariables(content, modifiers.to),
          ],
          parameterNames,
          written: {
            parameterTypes: writtenTypes,
            returnType: written(node, method) || returnType,
          },
          definition: {
            className,
            methodName: text(content, method),
            parameterTypes,
            returnType,
          },
        });
      }
    }
  }
  parsedFiles.set(file, methods);
  return methods;
}

/**
 * The methods a participant could be asked to write. As in our own tasks, public static ones of public
 * classes; only where there are none, LeetCode's way counts too: „class Solution { public int f() … }”,
 * there first of all in the class its file is called after. Next to a lone static one the other public
 * methods of public classes can be chosen too: it may only be their help, or of a Main beside the solution.
 */
function participantMethods(files: TaskFile[]) {
  const all = files
    .filter(({ type }) => type === 'EDITABLE')
    .flatMap(methodsIn)
    .filter(({ definition }) => !testMain(definition));
  const usual = all.filter((method) => method.usual);
  if (usual.length === 1)
    return [...usual, ...all.filter((method) => !method.usual && method.open)];
  if (usual.length) return usual;
  const main = all.filter(({ ofItsFile }) => ofItsFile);
  return main.length ? main : all;
}

/**
 * The method chosen, or the one there is no need to choose: the only one, or the only one that takes as many
 * arguments as the tests give. A lone static one among others stands for the task's method, as in our own
 * tasks, only while the tests say nothing else: it may be just a help.
 */
function chosenMethod(
  methods: MethodSource[],
  { given, rows }: Pick<SuiteMetadata, 'given' | 'rows'>,
  selection?: string,
) {
  const chosen = methods.find(
    ({ definition }) => javaMethodLabel(definition) === selection,
  );
  if (chosen || methods.length < 2) return chosen ?? methods[0];
  const usual = methods.filter((method) => method.usual);
  if (usual.length !== 1) return undefined;
  if (!given.length && !rows) return usual[0];
  const fitting = methods.filter(({ definition }) =>
    given.length
      ? given.every((count) => count === definition.parameterTypes.length)
      : definition.parameterTypes.length > 0,
  );
  return fitting.length === 1 ? fitting[0] : undefined;
}

export function javaMethodLabel({
  className,
  methodName,
  parameterTypes,
  returnType,
}: JavaMethod) {
  if (methodName === designedClass) return 'klasa ' + className;
  return (
    returnType +
    ' ' +
    className +
    '.' +
    methodName +
    '(' +
    parameterTypes.join(', ') +
    ')'
  );
}

function testMain({ methodName, parameterTypes, returnType }: JavaMethod) {
  return (
    methodName === 'main' &&
    returnType === 'void' &&
    parameterTypes.length === 1 &&
    parameterTypes[0] === 'String[]'
  );
}

/**
 * A name put together by the code ("losowy test " + i) is known only when it runs, but a written
 * part of it that no name may have is known now: that part, if there is one.
 */
function refusedPart(entry: MethodSource, node: SyntaxNode) {
  let refused: string | undefined;
  let first: SyntaxNode | null = node;
  // "a" + i + "b" is ("a" + i) + "b": the last part first, down to where the name begins.
  while (first?.name === 'BinaryExpression') {
    const last: SyntaxNode | null = first.lastChild;
    if (last?.name === 'StringLiteral') {
      const written = text(entry.content, last).slice(1, -1);
      if (!written.includes('\\') && !/^[\w.:-]*$/.test(written))
        refused = written;
    }
    first = first.firstChild;
  }
  if (first?.name !== 'StringLiteral') return refused;
  const written = text(entry.content, first).slice(1, -1);
  return written && !written.includes('\\') && !caseIdPattern.test(written)
    ? written
    : refused;
}

/** The arguments of a call, without the signs and comments between them. */
function argumentsOf(call: SyntaxNode) {
  const found: SyntaxNode[] = [];
  let node = call.getChild('ArgumentList')?.firstChild;
  for (; node; node = node.nextSibling)
    if (!/^(?:[(),]|.*Comment)$/.test(node.name)) found.push(node);
  return found;
}

/**
 * Whether a lone argument, as written, may be an array of objects with all the arguments in it: a variable, an
 * element of a table, new Object[] {…}. Not a number, a text, new int[] {…} nor ListNode.of(…).
 */
const mayBeRow = (code: string) =>
  /^new\s+[A-Z][\w$.<>,\s]*\[/.test(code) ||
  /^new\s+\w+(?:\s*\[[^\]]*\]){2}/.test(code) ||
  /^(?!(?:true|false|null)$)[a-z_$][\w$]*(?:\s*[.[(]|$)/.test(
    code.replace(/^new\s[\s\S]*/, '0'),
  );

/** The words in the texts of the code: a name may stand in one with others ("LRUCache put get".split(" ")). */
const textsIn = (code: string) =>
  [...code.matchAll(/"((?:[^"\\\n]|\\.)*)"?/g)].flatMap(
    (found) => found[1]!.match(/[\p{L}\p{N}_$]+/gu) ?? [],
  );

/** The same without the names of cases, which say nothing of the class. */
const caseNames = new RegExp(
  '(\\.\\s*(?:' + caseCalls.join('|') + ')\\s*\\(\\s*)"(?:[^"\\\\\\n]|\\\\.)*"',
  'g',
);
const textsBeside = (code: string) => textsIn(code.replace(caseNames, '$1'));

/** Whether a method called from the tests' main calls a whole class: only its texts can say which one. */
function callsElsewhere(content: string) {
  let found = false;
  parser
    .parse(withoutNestedTypes(content))
    .topNode.cursor()
    .iterate(({ node }) => {
      if (node.name !== 'MethodInvocation') return;
      const method = node.getChild('MethodName');
      found ||=
        !!method &&
        text(content, method) === 'calls' &&
        argumentsOf(node).length === 4;
    });
  return found;
}

/**
 * The names of the cases as written ([] when some come from the code itself), or one the tests cannot
 * have; how many arguments they give; and, when the tests are of a whole class, what names it.
 */
function caseIds(
  entry: MethodSource,
):
  | ({ ids: string[] } & Pick<SuiteMetadata, 'calls' | 'given' | 'rows'>)
  | { refused: string } {
  const body = entry.node.getChild('Block');
  if (!body) return { ids: [], given: [], rows: false };
  let calls: SuiteMetadata['calls'];
  const given = new Set<number>();
  let rows = false;
  const receivers = new Set<string>();
  body.cursor().iterate(({ node }) => {
    if (node.name !== 'Resource' && node.name !== 'VariableDeclarator') return;
    const creation = node.getChild('ObjectCreationExpression');
    const name = node.getChild('Definition');
    if (!creation || !name) return;
    const type = childType(creation);
    if (!type) return;
    const qualified = text(entry.content, type).replace(/\s/g, '');
    if (qualified === 'Cases' || qualified === 'codelobby.testing.Cases') {
      receivers.add(text(entry.content, name));
    }
  });
  const result: string[] = [];
  let unresolved = false;
  let refused: string | undefined;
  body.cursor().iterate(({ node }) => {
    if (node.name !== 'Identifier' || !receivers.has(text(entry.content, node)))
      return;
    const call = node.parent;
    if (call?.name === 'Resource' && call.getChild('Definition')) return;
    if (
      call?.name !== 'MethodInvocation' ||
      call.firstChild?.from !== node.from
    ) {
      unresolved = true;
      return;
    }
    const method = call.getChild('MethodName');
    const methodName = method ? text(entry.content, method) : '';
    if (methodName === 'close') return;
    const values = argumentsOf(call);
    if (methodName === 'calls') {
      const names = values[2] ? text(entry.content, values[2]) : '';
      calls = {
        inCall: [...(calls?.inCall ?? []), ...textsIn(names)],
        inFile: calls?.inFile ?? textsBeside(entry.content),
        // The class's name comes first: it is written out only when the list begins with a text.
        spelled: /^[^",]*[({]\s*"/.test(names) && calls?.spelled !== false,
      };
    } else if (caseCalls.includes(methodName) && values.length > 1) {
      const row =
        methodName !== 'equalOne' &&
        values.length === 3 &&
        mayBeRow(text(entry.content, values[2]!));
      if (row) rows = true;
      else given.add(values.length - 2);
    }
    const entryId = values[0];
    // A name written out can be judged wherever the call stands, also in a loop.
    if (entryId?.name === 'StringLiteral' && caseCalls.includes(methodName)) {
      const written = text(entry.content, entryId).slice(1, -1);
      if (!written.includes('\\') && !caseIdPattern.test(written))
        refused ??= written;
    }
    if (entryId?.name === 'BinaryExpression' && caseCalls.includes(methodName))
      refused ??= refusedPart(entry, entryId);
    for (let parent = call.parent; parent; parent = parent.parent) {
      if (
        /^(?:IfStatement|ForStatement|EnhancedForStatement|WhileStatement|DoStatement|SwitchExpression|LambdaExpression)$/.test(
          parent.name,
        )
      ) {
        unresolved = true;
        return;
      }
    }
    if (
      !method ||
      !entryId ||
      entryId.name !== 'StringLiteral' ||
      !caseCalls.includes(methodName)
    ) {
      unresolved = true;
      return;
    }
    const id = text(entry.content, entryId).slice(1, -1);
    if (!caseIdPattern.test(id)) {
      unresolved = true;
      return;
    }
    result.push(id);
  });
  if (refused !== undefined) return { refused };
  if (!calls && callsElsewhere(entry.content))
    calls = { inCall: [], inFile: textsBeside(entry.content), spelled: false };
  return {
    ids: unresolved ? [] : result,
    given: [...given],
    rows,
    ...(calls && { calls }),
  };
}

// What the server takes as the name of a class (with its package) and of a method.
const isClassName = (name: string) =>
  name.length <= 240 &&
  /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(name);
const isMethodName = (name: string) =>
  /^[A-Za-z_$][A-Za-z0-9_$]{0,127}$/.test(name);

function inferSuite(
  files: TaskFile[],
  label: string,
): SuiteMetadata | string | undefined {
  if (!files.length) return undefined;
  const entries = files
    .flatMap(methodsIn)
    .filter(({ usual, definition }) => usual && testMain(definition));
  if (entries.length !== 1) {
    return (
      'W plikach „' +
      label +
      '” umieść jedną publiczną klasę z metodą public static void main(String[] args).'
    );
  }
  const mainClass = entries[0].definition.className;
  if (!isClassName(mainClass))
    return 'W nazwie klasy i pakietu testów nie używaj polskich znaków.';
  const found = caseIds(entries[0]);
  if ('refused' in found)
    return (
      'Zmień nazwę przypadku „' +
      found.refused +
      '”: zacznij od litery albo cyfry i użyj tylko liter bez polskich znaków, cyfr oraz znaków . _ : - (bez spacji).'
    );
  return {
    mainClass,
    testIds: found.ids,
    given: found.given,
    rows: found.rows,
    ...(found.calls && { calls: found.calls }),
  };
}

const allTypes = new WeakMap<TaskFile, { names: string[]; package: string }>();

/** Every type at the top of a file, public or not, and the package the file is in. */
function typesIn(file: TaskFile) {
  let found = allTypes.get(file);
  if (!found) {
    const program = parser.parse(withoutNestedTypes(file.content)).topNode;
    const declared = program.getChild('PackageDeclaration');
    const name =
      declared?.getChild('ScopedIdentifier') ??
      declared?.getChild('Identifier');
    found = {
      package: name ? text(file.content, name).replace(/\s/g, '') : '',
      names: [...declarations, 'InterfaceDeclaration'].flatMap((kind) =>
        program.getChildren(kind).flatMap((type) => {
          const name =
            type.getChild('Definition') ?? type.getChild('Identifier');
          return name ? [text(file.content, name)] : [];
        }),
      ),
    };
    allTypes.set(file, found);
  }
  return found;
}

/** Java's own types one may well write in a method, which cannot be handed over as data. */
const unsupported = new RegExp(
  '^(?:' +
    [
      '[A-Z]|void|var|(?:java|javax)\\..*',
      // java.lang
      'Appendable|AutoCloseable|CharSequence|Class|Cloneable|Comparable|Enum|Error|Exception|Iterable|Math',
      'Process|Readable|Record|Runnable|StackTraceElement|StringBuffer|StringBuilder|System|Thread|ThreadLocal',
      'Throwable|Void|\\w+(?:Exception|Error)',
      // java.util, with what it has for functions, streams and threads
      'Abstract(?:Collection|List|Map|Queue|Set|SequentialList)|Arrays|Base64|BitSet|Calendar|Collections',
      '\\w*(?:Collector|Collectors|Comparator|Consumer|Function|Operator|Predicate|Supplier)|Currency|Date',
      'Dictionary|EnumMap|EnumSet|Enumeration|Formatter|GregorianCalendar|Hashtable|IdentityHashMap|\\w*Iterator',
      'Locale|Navigable(?:Map|Set)|Objects|Optional\\w*|PriorityQueue|Properties|Random|Scanner|Sequenced\\w+',
      'Sorted(?:Map|Set)|\\w*Spliterator|Stack|(?:Int|Long|Double)?Stream|StringJoiner|StringTokenizer|TimeZone',
      'Timer|UUID|Vector|WeakHashMap|Matcher|Pattern',
      'Atomic\\w+|\\w*Blocking(?:Queue|Deque)|Callable|CompletableFuture|Concurrent\\w+|CopyOnWrite\\w+',
      'CountDownLatch|CyclicBarrier|Executor\\w*|ForkJoin\\w+|Future|Lock|\\w+Lock|Semaphore|TimeUnit',
      // java.time, java.io, java.nio, java.net
      'Clock|DayOfWeek|Duration|Instant|Local(?:Date|Time|DateTime)|Month|Period|Year|Zone\\w+|ZonedDateTime',
      'BufferedReader|BufferedWriter|File|\\w*(?:InputStream|OutputStream)|Path|PrintStream|PrintWriter|Reader',
      'Writer|Serializable|URI|URL',
    ].join('|') +
    ')$',
);

type Problem = { error: string; missingClass?: string };

const fileName = (file: TaskFile) => file.path.split('/').at(-1)!;
const inQuotes = (files: TaskFile[]) =>
  files.map((file) => fileName(file)).join(', ');
const isTest = ({ type }: TaskFile) =>
  type === 'VISIBLE_TEST' || type === 'HIDDEN_TEST';

/** The name as a whole word, in a pattern that knows all letters. */
const whole = (name: string) =>
  '(?<![\\p{L}\\p{N}_$])' +
  name.replace(/[$.]/g, '\\$&') +
  '(?![\\p{L}\\p{N}_$])';

const codes = new WeakMap<TaskFile, string>();

/** The code without its comments and texts: LeetCode has a class written out in a comment over its starters. */
function codeOf(file: TaskFile) {
  let code = codes.get(file);
  if (code === undefined) {
    code = file.content.replace(
      /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""[\s\S]*?(?:"""|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/g,
      ' ',
    );
    codes.set(file, code);
  }
  return code;
}

/** Whether a file has a type of this name anywhere in it, also inside another. */
const declares = (file: TaskFile, name: string) =>
  typesIn(file).names.includes(name) ||
  new RegExp(
    '(?<![\\p{L}\\p{N}_$.])(?:class|interface|enum|record)\\s+' + whole(name),
    'u',
  ).test(codeOf(file));

/** A class the method itself takes or returns is known by its name alone, so it cannot be in a package. */
function sharedProblem(
  files: TaskFile[],
  shared: TaskFile,
  name: string,
  className: string,
): Problem | undefined {
  return typesIn(shared).package
    ? {
        error:
          'Klasa ' +
          name +
          ' musi być bez pakietu: usuń z jej pliku wiersz „package”.',
      }
    : unseenProblem(files, name, className);
}

/** A class without a package is seen only by files without one. */
function unseenProblem(
  files: TaskFile[],
  name: string,
  className: string,
): Problem | undefined {
  const packaged = files.filter(
    (file) =>
      typesIn(file).package &&
      (isTest(file) ||
        (file.type === 'EDITABLE' &&
          typesIn(file).names.includes(className.split('.').at(-1)!))),
  );
  if (packaged.length)
    return {
      error:
        'Klasa ' +
        name +
        ' jest bez pakietu, a klasy z pakietu jej nie widzą. Usuń wiersz „package” z: ' +
        inQuotes(packaged) +
        '.',
    };
  return undefined;
}

const missingClass = (name: string): Problem => ({
  error:
    'Metoda używa klasy ' +
    name +
    '. Dodaj ją w pliku tylko do odczytu, żeby znały ją i testy, i rozwiązanie.',
  missingClass: name,
});
const editableClass = (name: string): Problem => ({
  error:
    'Klasa ' +
    name +
    ' jest w pliku do edycji, więc uczestnik mógłby ją zmienić. Przenieś ją do osobnego pliku tylko do odczytu.',
});

/** What is wrong with a type of the method, when it is neither Java's own nor a shared class of the task. */
function typeProblem(
  files: TaskFile[],
  type: string,
  method: MethodSource,
): Problem | undefined {
  const name = type.replace(/(?:\[\])+$/, '');
  const unhandled = {
    error:
      'Nie obsługujemy typu ' +
      name +
      '. Użyj typów prostych (np. int), String, tablic, kolekcji (np. List, Set, Map) albo klasy z pliku tylko do odczytu.',
  };
  if (method.typeVariables.includes(name)) return unhandled;
  const homes = files.filter(
    (file) => !isTest(file) && typesIn(file).names.includes(name),
  );
  if (/[^\w$.]/.test(name))
    return {
      error:
        'W nazwie klasy ' +
        name +
        ' nie używaj polskich znaków: nie da się nazwać tak jej pliku.',
    };
  if (isJavaValueType(type)) {
    // An own LinkedList, as one writes it to learn how lists work: by the name alone it is Java's.
    const javas = new RegExp('\\bimport\\s+java\\.util\\.' + name + '\\s*;');
    return homes.length && !javas.test(method.content)
      ? {
          error:
            'Klasa ' +
            name +
            ' nazywa się tak samo jak klasa z Javy. Zmień jej nazwę, na przykład na Moja' +
            name +
            '.',
        }
      : undefined;
  }
  if (method.nested.includes(name)) return editableClass(name);
  const shared = homes.find(({ type }) => type === 'READ_ONLY');
  if (shared)
    return (
      sharedProblem(files, shared, name, method.definition.className) ??
      (fileName(shared) !== name + '.java'
        ? {
            error:
              'Klasa ' + name + ' musi mieć własny plik ' + name + '.java.',
          }
        : undefined)
    );
  if (homes.length) return editableClass(name);
  if (!/^[A-Za-z_$][\w$]*$/.test(name) || unsupported.test(name))
    return unhandled;
  return missingClass(name);
}

/**
 * The same of what a collection holds („List<TreeNode>”). Only objects travel here, not the class's name, so it
 * may be in a package or beside another class: it is enough that the tests and the solution can both use it.
 */
function memberProblem(
  files: TaskFile[],
  type: string,
  method: MethodSource,
  /** The method takes it: the tests' objects have to become objects of the solution's class. */
  taken = false,
): Problem | undefined {
  const written =
    /<(.*)>/s
      .exec(type)?.[1]
      ?.match(
        /[\p{L}_$][\p{L}\p{N}_$]*(?:\s*\.\s*[\p{L}_$][\p{L}\p{N}_$]*)*/gu,
      ) ?? [];
  for (const full of written) {
    const parts = full.split(/\s*\.\s*/);
    const name = parts.at(-1)!;
    if (
      /^(?:extends|super|java|javax)$/.test(parts[0]!) ||
      isJavaValueType(name) ||
      // Entries of a map travel as pairs.
      /^(?:Simple)?Entry$/.test(name) ||
      method.typeVariables.includes(name)
    )
      continue;
    const homes = files.filter((file) => !isTest(file) && declares(file, name));
    const shared = homes.find((file) => file.type === 'READ_ONLY');
    if (shared) {
      if (
        parts.length === 1 &&
        typesIn(shared).names.includes(name) &&
        !typesIn(shared).package
      ) {
        const problem = unseenProblem(files, name, method.definition.className);
        if (problem) return problem;
      }
    } else if (homes.length) {
      // Tests with a class of their own like it are fine: answers are compared by what they hold. What the
      // method takes is made anew by the class's full name, so both have to stand at the top of their files.
      const speaks = new RegExp(
        '\\bnew\\s+(?:[\\w$]+\\s*\\.\\s*)*' +
          whole(name) +
          '|' +
          whole(name) +
          '\\s*\\.',
        'u',
      );
      const own = (file: TaskFile) =>
        taken ? typesIn(file).names.includes(name) : declares(file, name);
      if (
        files.some((file) => isTest(file) && speaks.test(codeOf(file))) &&
        !(files.some((file) => isTest(file) && own(file)) && homes.some(own))
      )
        return editableClass(name);
    } else if (
      parts.length === 1 &&
      !unsupported.test(name) &&
      !new RegExp(
        '\\bimport\\s+javax?\\.[\\w$.]+\\.' + whole(name) + '\\s*;',
        'u',
      ).test(method.content)
    )
      return /[^\w$]/.test(name)
        ? { error: missingClass(name).error }
        : missingClass(name);
  }
  return undefined;
}

const unchangeable = new Set([
  ...['byte', 'short', 'int', 'long', 'char', 'float', 'double', 'boolean'],
  ...['Byte', 'Short', 'Integer', 'Long', 'Character', 'Float', 'Double'],
  ...['Boolean', 'String', 'Number', 'BigInteger', 'BigDecimal'],
]);

function methodProblem(
  files: TaskFile[],
  source: MethodSource,
): Problem | undefined {
  const method = source.definition;
  if (source.needsArguments)
    return {
      error:
        'Testy tworzą obiekt klasy ' +
        method.className.split('.').at(-1)! +
        ' bez podawania argumentów. Dodaj jej konstruktor bez parametrów albo zrób metodę static.',
    };
  if (method.parameterTypes.length > 8)
    return { error: 'Metoda może mieć najwyżej 8 parametrów.' };
  if (method.returnType === 'void') {
    const first = method.parameterTypes[0];
    if (first === undefined || unchangeable.has(first))
      return {
        error:
          'Metoda void nic nie zwraca, więc testy sprawdzą jej pierwszy argument. Musi to być coś, co da się zmienić, na przykład tablica albo lista.',
      };
  }
  for (const type of [
    ...method.parameterTypes,
    ...(method.returnType === 'void' ? [] : [method.returnType]),
  ]) {
    const problem = typeProblem(files, type, source);
    if (problem) return problem;
  }
  for (const type of source.written.parameterTypes) {
    const problem = memberProblem(files, type, source, true);
    if (problem) return problem;
  }
  const problem = memberProblem(files, source.written.returnType, source);
  if (problem) return problem;
  return undefined;
}

/**
 * The class the tests build and call by its methods' names, when they do so. The names may stand in the call,
 * or be put together before it; when no text in the tests names it, it is the only class there is.
 */
function designed(
  files: TaskFile[],
  calls: NonNullable<SuiteMetadata['calls']>[],
) {
  const own = files
    .filter(({ type }) => type === 'EDITABLE')
    .flatMap((file) =>
      typesIn(file).names.map((name) => ({
        name,
        from: typesIn(file).package,
      })),
    );
  // The class's name comes before those of its methods, and before any data.
  const among = (texts: string[]) => {
    const first = texts.find((text) => own.some(({ name }) => name === text));
    return own.find(({ name }) => name === first);
  };
  const found =
    among(calls.flatMap(({ inCall }) => inCall)) ??
    (calls.every(({ spelled }) => spelled)
      ? undefined
      : (among(calls.flatMap(({ inFile }) => inFile)) ??
        (own.length === 1 ? own[0] : undefined)));
  return (
    found && {
      className: [found.from, found.name].filter(Boolean).join('.'),
      methodName: designedClass,
      parameterTypes: ['List', 'List'],
      returnType: 'List',
    }
  );
}

const publicTypes = new WeakMap<TaskFile, string[]>();

/** The public types at the top of a file: Java takes one, called as the file is. */
function publicTypesIn(file: TaskFile) {
  let names = publicTypes.get(file);
  if (!names) {
    const program = parser.parse(withoutNestedTypes(file.content)).topNode;
    names = [
      ...declarations,
      'InterfaceDeclaration',
      'AnnotationTypeDeclaration',
    ].flatMap((kind) =>
      program.getChildren(kind).flatMap((type) => {
        const name = type.getChild('Definition') ?? type.getChild('Identifier');
        return name && type.getChild('Modifiers')?.getChild('public')
          ? [text(file.content, name)]
          : [];
      }),
    );
    publicTypes.set(file, names);
  }
  return names;
}

/**
 * A public class in a file of another name: Java does not compile it, and the participants could
 * not rename the file.
 */
export function misnamedClass(files: TaskFile[]) {
  for (const file of files) {
    const fileName = file.path.trim().split('/').at(-1)!;
    const className = publicTypesIn(file).find(
      (name) => name + '.java' !== fileName,
    );
    if (className) return { fileName, className };
  }
  return undefined;
}

export type JavaTestInference = {
  methods: JavaMethod[];
  method?: JavaMethod;
  publicSuite?: SuiteMetadata;
  hiddenSuite?: SuiteMetadata;
  error?: string;
  /** What the error is about: the method, one kind of tests, or the tests as a whole. */
  errorAt?: 'method' | 'public' | 'hidden' | 'tests';
  /** A class the method uses and no file has: it can be made with one click (sharedClass). */
  missingClass?: string;
  suites?: JavaSuites;
};

/** A parameter as the code writes it: its type with what a collection holds. */
export type JavaParameter = { name: string; type: string };

/** Both sets of tests, each as read, as what is wrong with it, or undefined when there is none. */
const suitesIn = (files: TaskFile[]) => ({
  publicSuite: inferSuite(
    files.filter(({ type }) => type === 'VISIBLE_TEST'),
    'Testy publiczne',
  ),
  hiddenSuite: inferSuite(
    files.filter(({ type }) => type === 'HIDDEN_TEST'),
    'Testy ukryte',
  ),
});

function readSuites(...suites: (SuiteMetadata | string | undefined)[]) {
  const read = suites.filter((suite) => typeof suite === 'object');
  return {
    calls: read.flatMap(({ calls }) => (calls ? [calls] : [])),
    given: [...new Set(read.flatMap(({ given }) => given))],
    rows: read.some(({ rows }) => rows),
  };
}

/**
 * The participant method's parameters, picked the same way as for the tests,
 * or why there are none yet: no editable file with a public static method,
 * several methods and none chosen in "Testy i ranking", or a whole class tested.
 */
export function javaMethodParameters(
  files: TaskFile[],
  selection?: string,
  /** Nobody can be asked: a method that is only the likeliest will not do. */
  sure = false,
):
  | { method: JavaMethod; returnType: string; parameters: JavaParameter[] }
  | { missing: 'file' | 'choice' | 'class' } {
  const { publicSuite, hiddenSuite } = suitesIn(files);
  const { calls, ...cases } = readSuites(publicSuite, hiddenSuite);
  if (calls.length) return { missing: 'class' };
  const methods = participantMethods(files);
  const source =
    sure && methods.length > 1
      ? undefined
      : chosenMethod(methods, cases, selection);
  if (!source) return { missing: methods.length ? 'choice' : 'file' };
  return {
    method: source.definition,
    returnType: source.written.returnType,
    parameters: source.written.parameterTypes.map((type, index) => ({
      type,
      name: source.parameterNames[index] ?? '',
    })),
  };
}

export function inferJavaTests(
  files: TaskFile[],
  selection?: string,
): JavaTestInference {
  const { publicSuite, hiddenSuite } = suitesIn(files);
  const anySuite = publicSuite || hiddenSuite;
  const { calls, ...cases } = readSuites(publicSuite, hiddenSuite);
  const wholeClass = calls.length ? designed(files, calls) : undefined;
  const sources = calls.length ? [] : participantMethods(files);
  const source = chosenMethod(sources, cases, selection);
  const methods = wholeClass
    ? [wholeClass]
    : sources.map(({ definition }) => definition);
  const method = wholeClass ?? source?.definition;
  const details = {
    methods,
    method,
    publicSuite: typeof publicSuite === 'object' ? publicSuite : undefined,
    hiddenSuite: typeof hiddenSuite === 'object' ? hiddenSuite : undefined,
  };
  if (!anySuite)
    return {
      ...details,
      error: 'Dodaj plik z testami publicznymi lub ukrytymi.',
      errorAt: 'tests',
    };
  if (typeof publicSuite === 'string')
    return { ...details, error: publicSuite, errorAt: 'public' };
  if (typeof hiddenSuite === 'string')
    return { ...details, error: hiddenSuite, errorAt: 'hidden' };
  if (!method) {
    return {
      ...details,
      error: methods.length
        ? 'Wybierz metodę uczestnika z listy.'
        : calls.length
          ? 'Testy przez „calls” podają najpierw nazwę klasy uczestnika, na przykład "Kolejka". Nie ma takiej klasy w plikach do edycji.'
          : 'Dodaj w pliku do edycji publiczną klasę z metodą public static.',
      errorAt: 'method',
    };
  }
  if (!isClassName(method.className) || !isMethodName(method.methodName)) {
    return {
      ...details,
      error:
        'W nazwie metody, klasy i pakietu nie używaj polskich znaków: zamiast policzSamogłoski napisz policzSamogloski.',
      errorAt: 'method',
    };
  }
  const problem = source && methodProblem(files, source);
  if (problem) return { ...details, ...problem, errorAt: 'method' };
  const example = files.find(hasExampleCase);
  if (example) {
    return {
      ...details,
      error:
        'W pliku ' +
        example.path.split('/').at(-1) +
        ' zmień przykładowy przypadek „zmien-mnie”: wpisz własną nazwę, oczekiwany wynik i argumenty.',
      errorAt: example.type === 'HIDDEN_TEST' ? 'hidden' : 'public',
    };
  }
  const ids = [
    ...(publicSuite?.testIds ?? []),
    ...(hiddenSuite?.testIds ?? []),
  ];
  if (ids.length > 200 || new Set(ids).size !== ids.length) {
    return {
      ...details,
      error:
        'Nie powtarzaj identyfikatorów. Wszystkie zestawy mogą łącznie zawierać do 200 przypadków.',
      errorAt: 'tests',
    };
  }
  const suite = ({ mainClass, testIds }: SuiteMetadata) => ({
    mainClass,
    testIds,
    method,
  });
  return {
    ...details,
    suites: {
      ...(publicSuite && { javaPublicTests: suite(publicSuite) }),
      ...(hiddenSuite && { javaHiddenTests: suite(hiddenSuite) }),
    },
  };
}
