// Generates oracle cases: Java scenes with "|" at the cursor, times typed prefixes.
// Writes cases.txt (for IntelliJ) and cases.json (for the editor's engine).
import fs from 'node:fs';

const cases = [];
const add = (id, mode, code) => cases.push({ id, mode, code });

const cls = (body, head = 'public class Solution', imports = 'import java.util.*;\nimport java.util.stream.*;\n\n') =>
  `${imports}${head} {\n${body}\n}\n`;

const fields = '    private int count;\n    private final List<String> names = new ArrayList<>();\n    static final int MAX = 10;\n\n';
const helpers = '    private int helper(int value) {\n        return value * 2;\n    }\n\n    static String label(String text) {\n        return text;\n    }\n';
const method = (body, params = 'int[] nums, String text') =>
  cls(`${fields}    public int solve(${params}) {\n        List<Integer> list = new ArrayList<>();\n        Map<String, Integer> counts = new HashMap<>();\n${body}\n        return 0;\n    }\n\n${helpers}`);
const staticMethod = (body) =>
  cls(`${fields}    public static void main(String[] args) {\n        int total = 0;\n${body}\n    }\n\n${helpers}`);
const voidMethod = (body) =>
  cls(`${fields}    void run(String name, int limit) {\n        boolean found = false;\n${body}\n    }\n\n${helpers}`);

const letters = 'abcdefghilmnoprstuvwyABCDHILMOPSST'.split('');
const scenes = {
  // Class bodies
  classBody: (p) => cls(`${fields}    ${p}|\n\n${helpers}`),
  classBodyAfterModifier: (p) => cls(`${fields}    public ${p}|\n\n${helpers}`),
  classBodyAfterStatic: (p) => cls(`${fields}    private static ${p}|\n\n${helpers}`),
  interfaceBody: (p) => cls(`    int size();\n\n    ${p}|`, 'public interface Shape'),
  enumBody: (p) => cls(`    RED, GREEN, BLUE;\n\n    ${p}|`, 'public enum Color'),
  recordBody: (p) => cls(`    ${p}|`, 'public record Point(int x, int y)'),
  implementsComparable: (p) => cls(`    int value;\n\n    ${p}|`, 'public class Node implements Comparable<Node>'),
  topLevel: (p) => `import java.util.*;\n\n${p}|\n`,
  // Statements
  statement: (p) => method(`        ${p}|`),
  statementStatic: (p) => staticMethod(`        ${p}|`),
  statementVoid: (p) => voidMethod(`        ${p}|`),
  statementInLoop: (p) => method(`        for (int i = 0; i < nums.length; i++) {\n            ${p}|\n        }`),
  statementAfterIf: (p) => method(`        if (nums.length > 0) {\n            count++;\n        }\n        ${p}|`),
  statementAfterTry: (p) => method(`        try {\n            count++;\n        }\n        ${p}|`),
  statementInSwitch: (p) => method(`        switch (text) {\n            case "a":\n                ${p}|\n        }`),
  statementInLambda: (p) => method(`        list.forEach(item -> {\n            ${p}|\n        });`),
  // Expressions
  assignInt: (p) => method(`        int value = ${p}|`),
  assignString: (p) => method(`        String value = ${p}|`),
  assignBoolean: (p) => method(`        boolean value = ${p}|`),
  assignList: (p) => method(`        List<String> value = ${p}|`),
  returnExpr: (p) => method(`        return ${p}|`),
  ifCondition: (p) => method(`        if (${p}|`),
  argument: (p) => method(`        helper(${p}|`),
  argumentString: (p) => method(`        label(${p}|`),
  printArgument: (p) => method(`        System.out.println(${p}|`),
  afterExpression: (p) => method(`        if (text ${p}|`),
  lambdaBody: (p) => method(`        list.forEach(item -> ${p}|`),
};

for (const [scene, make] of Object.entries(scenes)) {
  add(`${scene}--empty`, 'complete', make(''));
  for (const letter of letters) add(`${scene}--${letter}`, 'complete', make(letter));
}

const words = {
  classBody: ['pu', 'pub', 'pri', 'pro', 'st', 'sta', 'fi', 'vo', 'in', 'Str', 'Li', 'Ma', 'ps', 'psf', 'psvm', 'ma', 'toS', 'eq', 'has', 'get', 'set', 'cl', 'en', 'rec', 'ab', 'sy'],
  statement: ['so', 'sou', 'sout', 'fo', 'for', 'fori', 'it', 'ite', 'iter', 'itar', 'wh', 'if', 'ifn', 'inn', 'ret', 'th', 'thr', 'tr', 'sw', 'br', 'co', 'fin', 'va', 'Str', 'Li', 'Ar', 'Ha', 'Ma', 'Sy', 'Int', 'St', 'lst', 'mn', 'mx', 'nu', 'cou', 'nam', 'lis', 'he', 'la', 'sol', 'new', 'ass', 'do', 'cas', 'def'],
  statementInLoop: ['br', 'co', 'cont'],
  statementAfterIf: ['el', 'els'],
  statementAfterTry: ['ca', 'fi', 'cat'],
  statementInSwitch: ['br', 'ca', 'de', 'yi'],
  assignInt: ['co', 'nu', 'Ma', 'In', 'he', 'te', 'ne', 'MA', 'li'],
  assignString: ['te', 'St', 'la', 'na', 'nu', 'Str'],
  assignBoolean: ['tr', 'fa', 'nu', 'te', 'li'],
  returnExpr: ['co', 'nu', 'he', 'tr', 'ne'],
  ifCondition: ['te', 'nu', 'co', 'li', 'tr', '!'],
  argument: ['co', 'nu', 'MA', 'he'],
  afterExpression: ['in', 'ins'],
};
for (const [scene, list] of Object.entries(words)) {
  for (const word of list) add(`${scene}--w-${word}`, 'complete', scenes[scene](word));
}

// Member access on many types.
const receivers = {
  string: 'text',
  list: 'list',
  map: 'counts',
  array: 'nums',
  builder: 'new StringBuilder()',
  integerStatic: 'Integer',
  mathStatic: 'Math',
  arraysStatic: 'Arrays',
  collectionsStatic: 'Collections',
  characterStatic: 'Character',
  stringStatic: 'String',
  systemOut: 'System.out',
  thisRef: 'this',
  streamChain: 'list.stream()',
  streamFilter: 'list.stream().filter(x -> x > 0)',
  intStream: 'IntStream.range(0, 5)',
  mapEntry: 'counts.entrySet().iterator().next()',
  mapGet: 'counts.get("a")',
  listGet: 'list.get(0)',
  charAt: 'text.charAt(0)',
  deque: 'new ArrayDeque<Integer>()',
  pq: 'new PriorityQueue<int[]>()',
  optional: 'list.stream().findFirst()',
  set: 'new HashSet<String>()',
  treeMap: 'new TreeMap<String, Integer>()',
  collectorsStatic: 'Collectors',
  comparatorStatic: 'Comparator',
  objectsStatic: 'Objects',
};
for (const [name, receiver] of Object.entries(receivers)) {
  for (const p of ['', 'a', 'c', 'g', 's', 'i', 'r', 't', 'f', 'm', 'e', 'l', 'p', 'v', 'n', 'h', 'd', 'b']) {
    add(`member-${name}--${p || 'empty'}`, 'complete', method(`        ${receiver}.${p}|`));
  }
}
// Postfix templates.
for (const [name, receiver] of Object.entries({ list: 'list', array: 'nums', string: 'text', bool: 'text.isEmpty()', int: 'count' })) {
  for (const p of ['fo', 'for', 'fori', 'forr', 'var', 'if', 'not', 'nu', 'nn', 'sout', 'ret', 'par', 'cast', 'whi', 'str', 'opt', 'sw', 'th', 'tr', 'arg', 'el']) {
    add(`postfix-${name}--${p}`, 'complete', method(`        ${receiver}.${p}|`));
  }
}

// Types.
const typeScenes = {
  afterNew: (p) => method(`        Object value = new ${p}|`),
  afterNewList: (p) => method(`        List<String> value = new ${p}|`),
  afterNewMap: (p) => method(`        Map<String, Integer> value = new ${p}|`),
  afterNewDeque: (p) => method(`        Deque<Integer> value = new ${p}|`),
  afterNewArray: (p) => method(`        int[] value = new ${p}|`),
  afterNewComparator: (p) => method(`        Comparator<String> value = new ${p}|`),
  extendsClass: (p) => `import java.util.*;\n\npublic class Solution extends ${p}|`,
  implementsIface: (p) => `import java.util.*;\n\npublic class Solution implements ${p}|`,
  throwsClause: (p) => cls(`    void f() throws ${p}|`),
  catchClause: (p) => method(`        try {\n            count++;\n        } catch (${p}|`),
  genericArg: (p) => method(`        List<${p}|`),
  mapValueArg: (p) => method(`        Map<String, ${p}|`),
  instanceofType: (p) => method(`        Object o = text;\n        if (o instanceof ${p}|`),
  annotation: (p) => cls(`    @${p}|\n    public String toString() { return ""; }`),
  caseEnum: (p) => cls(`    enum Color { RED, GREEN, BLUE }\n\n    void f(Color c) {\n        switch (c) {\n            case ${p}|\n        }\n    }`),
  importStmt: (p) => `import java.util.${p}|\n\npublic class Solution {}\n`,
  importPkg: (p) => `import java.${p}|\n\npublic class Solution {}\n`,
};
for (const [scene, make] of Object.entries(typeScenes)) {
  for (const p of ['', 'A', 'L', 'H', 'S', 'I', 'C', 'D', 'P', 'T', 'O', 'E', 'R', 'N', 'M', 'B', 'Q', 'a', 'i', 's', 'l']) {
    add(`${scene}--${p || 'empty'}`, 'complete', make(p));
  }
}

// Names for new variables.
const nameScenes = {
  'String': 'String', 'int': 'int', 'listString': 'List<String>', 'mapStringInteger': 'Map<String, Integer>',
  'intArray': 'int[]', 'builder': 'StringBuilder', 'dequeInt': 'Deque<Integer>', 'node': 'Node', 'char': 'char',
  'boolean': 'boolean', 'long': 'long', 'double': 'double', 'setInteger': 'Set<Integer>', 'charArray': 'char[]',
  'stringArray': 'String[]', 'pqArray': 'PriorityQueue<int[]>', 'listList': 'List<List<Integer>>', 'scanner': 'Scanner',
};
for (const [name, type] of Object.entries(nameScenes)) {
  for (const p of ['', 'a', 'n', 's', 'm', 'r', 'c', 'i']) {
    add(`name-local-${name}--${p || 'empty'}`, 'complete', cls(`    static class Node {}\n\n    void f() {\n        ${type} ${p}|\n    }`));
  }
  add(`name-param-${name}`, 'complete', cls(`    static class Node {}\n\n    void f(${type} |) {}`));
  add(`name-field-${name}`, 'complete', cls(`    static class Node {}\n\n    private ${type} |`));
  add(`name-foreach-${name}`, 'complete', cls(`    static class Node {}\n\n    void f(List<${type.replace(/^(int|char|boolean|long|double)$/, (t) => ({ int: 'Integer', char: 'Character', boolean: 'Boolean', long: 'Long', double: 'Double' })[t])}> items) {\n        for (${type.replace(/^(int|char|boolean|long|double)$/, (t) => ({ int: 'Integer', char: 'Character', boolean: 'Boolean', long: 'Long', double: 'Double' })[t])} |`));
}

// Errors.
const errorScenes = {
  missingSemicolonInt: '        int a = 5\n        int b = 6;',
  missingSemicolonCall: '        System.out.println("x")\n        count++;',
  missingSemicolonReturn: '        count = 3\n        return count;',
  missingSemicolonBeforeBrace: '        int a = 5\n',
  missingSemicolonDecl: '        String s = "x"\n        s.length();',
  missingSemicolonNew: '        List<String> l = new ArrayList<>()\n        l.add("x");',
  missingSemicolonChain: '        text.trim()\n            .length();',
  missingSemicolonContinued: '        int sum = count\n            + 5;',
  incompatibleIntMap: '        int a = new HashMap<>();',
  incompatibleIntString: '        int a = "x";',
  incompatibleStringInt: '        String s = 5;',
  incompatibleIntDouble: '        int a = 5.0;',
  incompatibleLongBox: '        Long l = 5;',
  incompatibleListMap: '        List<String> l = new HashMap<String, String>();',
  incompatibleBoolean: '        boolean b = 1;',
  incompatibleChar: '        char c = "a";',
  okWidening: '        long a = 5;\n        double d = a;\n        float f = 1;\n        Object o = 5;\n        Number n = 5;\n        char c = 65;\n        int x = \'a\';\n        Integer i = 5;\n        int j = i;\n        List<Integer> li = new ArrayList<>();\n        Collection<Integer> ci = li;\n        Iterable<Integer> it = li;',
  incompatibleReturn: '        String s = text;\n        return s;',
  unresolvedVar: '        int a = cuont + 1;',
  unresolvedMethod: '        helpr(5);',
  unresolvedClass: '        Strin s = "x";',
  unresolvedMember: '        text.lenght();',
  missingImport: null,
  wrongArgs: '        helper();',
  wrongArgsType: '        helper("x");',
  unbalancedParen: '        System.out.println((count);',
  missingParen: '        System.out.println(count;',
  missingBrace: '        if (count > 0) {\n            count++;\n',
  extraBrace: '        count++;\n        }\n    }',
  duplicateVar: '        int a = 1;\n        int a = 2;',
  uninitialized: '        int a;\n        count = a;',
  unreachable: '        return 1;\n        count++;',
  nonStaticFromStatic: null,
  assignFinal: '        final int a = 1;\n        a = 2;',
  missingReturn: null,
  voidReturnValue: null,
  stringMinus: '        String s = text - 1;',
  compareStrings: '        boolean b = text > "a";',
  breakOutside: '        break;',
  callOnPrimitive: '        count.toString();',
  arrayIndexType: '        int a = nums["0"];',
  ternary: '        int a = count > 0 ? "x" : 1;',
  lambdaBad: '        list.forEach(x -> x.length());',
  wrongGeneric: '        List<int> l = new ArrayList<>();',
  newAbstract: '        List<String> l = new List<>();',
  unhandled: '        Thread.sleep(10);',
  charPlus: '        char c = \'a\' + 1;\n        char d = c + 1;',
};
for (const [name, body] of Object.entries(errorScenes)) {
  if (body === null) continue;
  add(`error-${name}`, 'highlight', method(body));
}
add('error-missingImport', 'highlight', 'public class Solution {\n    void f() {\n        List<String> l = new ArrayList<>();\n        Map<String, Integer> m = new HashMap<>();\n    }\n}\n');
add('error-nonStaticFromStatic', 'highlight', cls('    int count;\n\n    void inst() {}\n\n    static void f() {\n        count++;\n        inst();\n    }'));
add('error-missingReturn', 'highlight', cls('    int f(int a) {\n        if (a > 0) {\n            return 1;\n        }\n    }'));
add('error-voidReturnValue', 'highlight', cls('    void f() {\n        return 5;\n    }'));
add('error-fieldMissingSemicolon', 'highlight', cls('    private int a = 5\n    private int b = 6;'));
add('error-methodNoBody', 'highlight', cls('    void f()\n    void g() {}'));
add('error-missingClassBrace', 'highlight', 'public class Solution {\n    void f() {\n    }\n');
add('error-statementOutside', 'highlight', cls('    count++;\n    int count;'));
add('error-ok', 'highlight', method('        for (int i = 0; i < nums.length; i++) {\n            if (nums[i] > count) count = nums[i];\n        }\n        list.add(count);\n        counts.merge(text, 1, Integer::sum);'));

const txt = cases.map(({ id, mode, code }) => `=== ${id} | ${mode}\n${mode === 'complete' ? code.replace('|', '<caret>') : code}`).join('');
fs.writeFileSync(new URL('./cases.txt', import.meta.url), txt);
fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log(cases.length, 'cases');
