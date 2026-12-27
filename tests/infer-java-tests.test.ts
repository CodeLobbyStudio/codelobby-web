import { describe, expect, it } from 'vitest';
import {
  inferJavaTests,
  javaMethodParameters,
  misnamedClass,
} from '../src/features/lobby/inferJavaTests';
import type { TaskFile } from '../src/features/lobby/lobbyApi';

const solution = (
  code = 'public class Solution { public static int solve(String text) { return 0; } }',
) =>
  ({ path: 'src/Solution.java', type: 'EDITABLE', content: code }) as TaskFile;
const tests = (body: string, name = 'PublicTests', head = '') =>
  ({
    path: `tests/${name}.java`,
    type: 'VISIBLE_TEST',
    content: `${head}public class ${name} { public static void main(String[] args) throws Exception { try (var tests = new codelobby.testing.Cases(args)) { ${body} } } }`,
  }) as TaskFile;

describe('the names of test cases', () => {
  it.each([
    ['a space', 'pusta lista'],
    ['a Polish letter', 'środek'],
    ['a minus in front', '-1'],
    ['nothing in it', ''],
  ])('are refused with %s, as the test server refuses them', (_what, name) => {
    const found = inferJavaTests([
      solution(),
      tests(`tests.equal("ok-1", 0, ""); tests.equal("${name}", 0, "");`),
    ]);
    expect(found.errorAt).toBe('public');
    expect(found.error).toContain(`Zmień nazwę przypadku „${name}”`);
    expect(found.suites).toBeUndefined();
  });

  it('are refused in a loop too, where the rest of them is read only when run', () => {
    const wrong = 'for (int i = 0; i < 2; i++) tests.equal("mój test", 0, "");';
    expect(inferJavaTests([solution(), tests(wrong)]).errorAt).toBe('public');
    // Put together by the code: known only when it runs.
    const read = 'for (int i = 0; i < 2; i++) tests.equal("test-" + i, 0, "");';
    const found = inferJavaTests([solution(), tests(read)]);
    expect(found.error).toBeUndefined();
    expect(found.suites?.javaPublicTests?.testIds).toEqual([]);
  });

  it.each([
    ['"losowy test " + i', 'losowy test '],
    ['"średni-" + i', 'średni-'],
    ['i + " test"', ' test'],
    ['"-" + i', '-'],
    ['"t" + i + " z " + n', ' z '],
  ])('are refused when put together with %s', (name, part) => {
    const found = inferJavaTests([
      solution(),
      tests(`for (int i = 0; i < 2; i++) tests.equal(${name}, 0, "");`),
    ]);
    expect(found.errorAt).toBe('public');
    expect(found.error).toContain(`Zmień nazwę przypadku „${part}”`);
  });

  it.each(['"t-" + i', '"" + i', '"t" + i + ":" + (n + 1)', 'names[i] + "-a"'])(
    'are left to the test server when put together with %s',
    (name) => {
      const found = inferJavaTests([
        solution(),
        tests(`for (int i = 0; i < 2; i++) tests.equal(${name}, 0, "");`),
      ]);
      expect(found.error).toBeUndefined();
      expect(found.suites?.javaPublicTests?.testIds).toEqual([]);
    },
  );

  it('are taken as they are when the test server takes them', () => {
    const found = inferJavaTests([
      solution(),
      tests(
        'tests.equal("pusta-lista", 0, ""); tests.equal("a.b:c_2", 0, "");',
      ),
    ]);
    expect(found.error).toBeUndefined();
    expect(found.suites?.javaPublicTests?.testIds).toEqual([
      'pusta-lista',
      'a.b:c_2',
    ]);
  });
});

describe('the names in the code', () => {
  it.each([
    [
      'the method',
      'public class Solution { public static int policzSamogłoski(String t) { return 0; } }',
    ],
    [
      'the package',
      'package zajęcia; public class Solution { public static int solve(String t) { return 0; } }',
    ],
  ])(
    'have no Polish letters in %s: the server would refuse them',
    (_what, code) => {
      const found = inferJavaTests([
        solution(code),
        tests('tests.equal("a", 0, "");'),
      ]);
      expect(found.errorAt).toBe('method');
      expect(found.error).toContain('polskich znaków');
    },
  );

  it('have none in the tests either', () => {
    const found = inferJavaTests([
      solution(),
      tests('tests.equal("a", 0, "");', 'PublicTests', 'package zajęcia; '),
    ]);
    expect(found.errorAt).toBe('public');
    expect(found.error).toContain('polskich znaków');
  });
});

describe('a public class', () => {
  it('is called as its file, or nobody could compile the task', () => {
    expect(misnamedClass([solution(), tests('')])).toBeUndefined();
    expect(
      misnamedClass([
        solution(),
        solution(
          'package a; class Pomoc {} public record Kalkulator(List<List<Integer>> x) {}',
        ),
      ]),
    ).toEqual({ fileName: 'Solution.java', className: 'Kalkulator' });
    expect(
      misnamedClass([solution('public @interface Znak {}')])?.className,
    ).toBe('Znak');
    // Not public, it may be called anything; so may one inside another.
    expect(
      misnamedClass([
        solution('class Inna { public static class Para {} } enum Kolor { A }'),
      ]),
    ).toBeUndefined();
  });
});

describe('tasks written as at LeetCode', () => {
  const file = (path: string, type: TaskFile['type'], content: string) =>
    ({ path, type, content }) as TaskFile;
  const listNode = file(
    'src/ListNode.java',
    'READ_ONLY',
    'public class ListNode { public int val; public ListNode next; }',
  );
  const leet = solution(
    'class Solution { public ListNode reverse(ListNode head) { return head; } }',
  );
  const nodeTests = tests('tests.equal("a", ListNode.of(1), ListNode.of(1));');

  it('take a class of a read-only file, a method without static and a class not public', () => {
    const found = inferJavaTests([leet, listNode, nodeTests]);
    expect(found.error).toBeUndefined();
    expect(found.suites?.javaPublicTests?.method).toEqual({
      className: 'Solution',
      methodName: 'reverse',
      parameterTypes: ['ListNode'],
      returnType: 'ListNode',
    });
  });

  it('say which class is missing, or stands where the participant could change it', () => {
    const missing = inferJavaTests([leet, nodeTests]);
    expect(missing.errorAt).toBe('method');
    expect(missing.missingClass).toBe('ListNode');
    const editable = inferJavaTests([
      leet,
      { ...listNode, type: 'EDITABLE' },
      nodeTests,
    ]);
    expect(editable.error).toContain('uczestnik mógłby ją zmienić');
    expect(editable.missingClass).toBeUndefined();
    const packaged = inferJavaTests([
      leet,
      { ...listNode, content: 'package dane;\n' + listNode.content },
      nodeTests,
    ]);
    expect(packaged.error).toContain('bez pakietu');
  });

  it.each([
    'Function<Integer, Integer>',
    'Optional<String>',
    'T',
    'Iterator<Integer>',
  ])('still refuse %s, which cannot be handed over as data', (type) => {
    const found = inferJavaTests([
      solution(
        `public class Solution { public static int f(${type} x) { return 0; } }`,
      ),
      tests('tests.equal("a", 0, null);'),
    ]);
    expect(found.error).toContain('Nie obsługujemy typu');
    expect(found.missingClass).toBeUndefined();
  });

  it('take a void method that changes its first argument, and only such a one', () => {
    const inPlace = (first: string) =>
      inferJavaTests([
        solution(`class Solution { public void f(${first} a, int k) {} }`),
        tests('tests.equal("a", new int[]{1}, new int[]{1}, 1);'),
      ]);
    expect(inPlace('int[]').suites?.javaPublicTests?.method?.returnType).toBe(
      'void',
    );
    expect(inPlace('String').error).toContain('pierwszy argument');
  });

  it('take a whole class when the tests call it by the names of its methods', () => {
    const call =
      'tests.calls("a", Arrays.asList(null, 1), List.of("Kolejka", "ile"), List.of(List.of(), List.of()));';
    const queue = file(
      'src/Kolejka.java',
      'EDITABLE',
      'class Kolejka { public int ile() { return 1; } public void dodaj(int x) {} }',
    );
    const found = inferJavaTests([queue, tests(call)]);
    expect(found.error).toBeUndefined();
    expect(found.suites?.javaPublicTests?.method).toEqual({
      className: 'Kolejka',
      methodName: 'new',
      parameterTypes: ['List', 'List'],
      returnType: 'List',
    });
    expect(found.suites?.javaPublicTests?.testIds).toEqual(['a']);
    const none = inferJavaTests([
      { ...queue, content: 'class Stos {}' },
      tests(call),
    ]);
    expect(none.error).toContain('nazwę klasy uczestnika');
  });

  it('leave a task of our own kind as it was, whatever else its file has', () => {
    const own = solution(
      'public class Solution { public static int solve(int a) { return a; } public int other() { return 1; } } class Helper { public int more() { return 2; } }',
    );
    const found = inferJavaTests([
      own,
      tests('tests.equal("a", 1, 1); tests.anyOrder("b", 1, 1);'),
    ]);
    expect(found.method?.methodName).toBe('solve');
    expect(found.error).toBeUndefined();
    // The other public one of the same class can be chosen: the static one may only be its help.
    expect(found.methods.map(({ methodName }) => methodName)).toEqual([
      'solve',
      'other',
    ]);
  });

  it('take the method the tests give the arguments of, not a static help beside it', () => {
    const files = [
      solution(
        'public class Solution { public int[] twoSum(int[] n, int t) { return null; } public static void print(int[] a) {} }',
      ),
      tests('tests.equal("a", new int[]{0, 1}, new int[]{2, 7}, 9);'),
    ];
    expect(inferJavaTests(files).method?.methodName).toBe('twoSum');
    const parameters = javaMethodParameters(files);
    expect('method' in parameters && parameters.method.methodName).toBe(
      'twoSum',
    );
    expect(
      inferJavaTests(files, 'void Solution.print(int[])').method?.methodName,
    ).toBe('print');
  });

  it('name a whole class with its package, and find it when its name is not in the call', () => {
    const queue = file(
      'src/kolejki/Kolejka.java',
      'EDITABLE',
      'package kolejki; public class Kolejka { public int ile() { return 0; } }',
    );
    const inCall =
      'tests.calls("a", Arrays.asList(null, 0), List.of("Kolejka", "ile"), List.of(List.of(), List.of()));';
    const before =
      'var names = List.of("Kolejka", "ile"); tests.calls("a", expected, names, given);';
    const built =
      'var names = new ArrayList<String>(); names.add(first); tests.calls("a", expected, names, given);';
    for (const body of [inCall, before, built]) {
      const found = inferJavaTests([queue, tests(body)]);
      expect(found.error).toBeUndefined();
      expect(found.method?.className).toBe('kolejki.Kolejka');
      expect(javaMethodParameters([queue, tests(body)])).toEqual({
        missing: 'class',
      });
    }
  });

  it('say that a class without a package is not seen from one', () => {
    const packaged = {
      ...leet,
      content: 'package lab; public ' + leet.content,
    };
    const found = inferJavaTests([packaged, listNode, nodeTests]);
    expect(found.error).toContain('Usuń wiersz „package” z: Solution.java.');
    const inTests = inferJavaTests([
      leet,
      listNode,
      tests(
        'tests.equal("a", ListNode.of(1), ListNode.of(1));',
        'PublicTests',
        'package lab; ',
      ),
    ]);
    expect(inTests.error).toContain('PublicTests.java');
  });

  it('look inside collections too', () => {
    const trees = solution(
      'class Solution { public List<TreeNode> all(int n) { return null; } }',
    );
    const body = tests('tests.equal("a", List.of(TreeNode.of(1)), 1);');
    expect(inferJavaTests([trees, body]).missingClass).toBe('TreeNode');
    const node = 'class TreeNode { int val; }';
    const editable = inferJavaTests([
      solution(trees.content + ' ' + node),
      body,
    ]);
    expect(editable.error).toContain('uczestnik mógłby ją zmienić');
    expect(
      inferJavaTests([
        trees,
        file('src/TreeNode.java', 'READ_ONLY', 'public ' + node),
        body,
      ]).error,
    ).toBeUndefined();
  });

  it.each([
    'public <Key extends Comparable<Key>> List<Key> sort(List<Key> a) { return a; }',
    'public Map<Character, List<int[]>> f(List<? extends Number> a) { return null; }',
    'public List<Map.Entry<String, Integer>> f(List<String> a) { return null; }',
    'public List<Para> f(List<String> a) { return null; } record Para(int a, int b) {}',
  ])('find nothing wrong in „%s”', (method) => {
    const found = inferJavaTests([
      solution('class Solution { ' + method + ' }'),
      tests('tests.equal("a", null, List.of());'),
    ]);
    expect(found.error).toBeUndefined();
  });

  it('do not take a row of a table for one argument', () => {
    const rows =
      'for (int i = 0; i < 2; i++) tests.equal("t" + i, wyniki[i], dane[i]);';
    const beside = (more: string) =>
      inferJavaTests([
        solution(
          'public class Solution { public static int nwd(int a, int b) { return a; } ' +
            more +
            ' }',
        ),
        tests(rows),
      ]);
    expect(beside('').method?.methodName).toBe('nwd');
    const asked = beside('public boolean parzysta(int n) { return true; }');
    expect(asked.method).toBeUndefined();
    expect(asked.error).toBe('Wybierz metodę uczestnika z listy.');
    // Written out, an array of numbers is one argument; a node made by its class too.
    for (const one of ['new int[]{1, 2}', 'ListNode.of(1)', '5', '"a"'])
      expect(
        inferJavaTests([
          solution(
            'public class Solution { public static int max(int a, int b) { return a; } public int f(Object o) { return 0; } }',
          ),
          tests('tests.equal("a", 1, ' + one + ');'),
        ]).method?.methodName,
      ).toBe('f');
  });

  it('see through a Main with a helper beside the solution', () => {
    const files = [
      file(
        'src/Main.java',
        'EDITABLE',
        'public class Main { public static void main(String[] args) {} public static int suma(int a, int b) { return a + b; } }',
      ),
      solution(
        'public class Solution { public int ile(int[] a) { return a.length; } }',
      ),
      tests('tests.equal("a", 2, new int[] {1, 2});'),
    ];
    const found = inferJavaTests(files);
    expect(found.method).toMatchObject({
      className: 'Solution',
      methodName: 'ile',
    });
    expect(found.methods).toHaveLength(2);
  });

  it('mind only a class nested in the solution itself', () => {
    const found = inferJavaTests([
      solution(
        'class Solution { public ListNode middle(ListNode head) { return head; } } class Kolejka { private static class ListNode { int key; } }',
      ),
      listNode,
      nodeTests,
    ]);
    expect(found.error).toBeUndefined();
  });

  it('refuse objects the solution could never be given', () => {
    const people = solution(
      'public class Solution { public record Osoba(String imie) {} public static List<Osoba> f(List<Osoba> l) { return l; } }',
    );
    const given = (body: string, more = '') =>
      inferJavaTests([
        people,
        {
          ...tests(body),
          content: tests(body).content.replace(/\}$/, more + '}'),
        },
      ]).error;
    expect(
      given('tests.equal("a", null, List.of(new Solution.Osoba("Ala")));'),
    ).toContain('Klasa Osoba jest w pliku do edycji');
    expect(
      given(
        'tests.equal("a", null, List.of(new Osoba("Ala")));',
        ' record Osoba(String imie) {} ',
      ),
    ).toContain('Klasa Osoba jest w pliku do edycji');
    // As an answer it is compared by what it holds.
    expect(
      inferJavaTests([
        solution(
          'public class Solution { public record Osoba(String imie) {} public static List<Osoba> f(int n) { return null; } }',
        ),
        {
          ...tests('tests.equal("a", List.of(new Osoba("Ala")), 1);'),
          content: tests(
            'tests.equal("a", List.of(new Osoba("Ala")), 1);',
          ).content.replace(/\}$/, ' record Osoba(String imie) {} }'),
        },
      ]).error,
    ).toBeUndefined();
  });

  it('know what is imported from Java', () => {
    const found = inferJavaTests([
      solution(
        'import java.util.Map.Entry; import java.util.concurrent.DelayQueue; class Solution { public List<Entry<String, Integer>> f(List<DelayQueue> a) { return null; } }',
      ),
      tests('tests.equal("a", null, null);'),
    ]);
    expect(found.missingClass).toBeUndefined();
    expect(found.error).toBeUndefined();
  });

  it('take the class named first in the calls, not one named in the data', () => {
    const shop = [
      file(
        'src/Produkt.java',
        'EDITABLE',
        'public class Produkt { public int getCena() { return 0; } }',
      ),
      file(
        'src/Sklep.java',
        'EDITABLE',
        'public class Sklep { public int ile() { return 0; } }',
      ),
    ];
    const named = (body: string) =>
      inferJavaTests([...shop, tests(body)]).method?.className;
    expect(
      named(
        'var metody = List.of("Sklep", "ile"); tests.calls("a", expected, metody, List.of(List.of(), List.of("Produkt 1")));',
      ),
    ).toBe('Sklep');
    expect(
      named(
        'String klasa = "Sklep"; tests.calls("Produkt-1", expected, List.of(klasa, "ile"), given);',
      ),
    ).toBe('Sklep');
  });

  it('read a large or broken file at once', () => {
    const started = performance.now();
    for (const hard of [
      '/* >> ' + 'a<'.repeat(60_000) + ' */',
      "'" + "\\'".repeat(60_000),
      '"' + '\\"'.repeat(60_000),
    ])
      inferJavaTests([
        solution(
          'public class Solution { public int f(int a) { return 0; } } ' + hard,
        ),
        tests('tests.equal("a", 1, 1);'),
      ]);
    expect(performance.now() - started).toBeLessThan(8_000);
  });

  it('see no class in a comment, where LeetCode writes it out', () => {
    const starter =
      '/**\n * Definition for a binary tree node.\n * public class TreeNode {\n *     int val;\n * }\n */\nclass Solution { public List<TreeNode> generateTrees(int n) { return null; } }';
    for (const call of ['TreeNode.of(1)', 'null'])
      expect(
        inferJavaTests([
          solution(starter),
          tests('tests.equal("a", ' + call + ', 1);'),
        ]).missingClass,
      ).toBe('TreeNode');
  });

  it('take a packaged class inside a collection, as the test server does', () => {
    const point = file(
      'src/lab/Point.java',
      'READ_ONLY',
      'package lab; public record Point(int x, int y) {}',
    );
    const area = (type: string, more: TaskFile[]) =>
      inferJavaTests([
        file(
          'src/lab/Solution.java',
          'EDITABLE',
          'package lab; public class Solution { public static int f(List<' +
            type +
            '> points) { return 0; } }',
        ),
        ...more,
        tests('tests.equal("a", 4, given);', 'PublicTests', 'package lab; '),
      ]).error;
    expect(area('Point', [point])).toBeUndefined();
    expect(area('lab.Point', [point])).toBeUndefined();
    expect(
      area('Dane.Punkt', [
        file(
          'src/lab/Dane.java',
          'READ_ONLY',
          'package lab; public class Dane { public record Punkt(int x) {} }',
        ),
      ]),
    ).toBeUndefined();
    expect(area('java.math.BigInteger', [])).toBeUndefined();
  });

  it('read names with Polish letters whole', () => {
    const books = 'public class Solution { public static int f(';
    const inside = inferJavaTests([
      solution(books + 'List<Książka> k) { return 0; } }'),
      tests('tests.equal("a", 1, null);'),
    ]);
    expect(inside.error).toContain('Metoda używa klasy Książka.');
    expect(inside.missingClass).toBeUndefined();
    const direct = inferJavaTests([
      solution(books + 'Książka k) { return 0; } }'),
      tests('tests.equal("a", 1, null);'),
    ]);
    expect(direct.error).toContain('nie używaj polskich znaków');
  });

  it('know a class nested in the solution from one beside it', () => {
    const nested = solution(
      'public class Solution { static class Node { int val; Node next; } public static int length(Node head) { return 0; } }',
    );
    const body = tests('tests.equal("a", 1, new Node(1));');
    for (const files of [
      [nested, body],
      [
        nested,
        file('src/Node.java', 'READ_ONLY', 'public class Node {}'),
        body,
      ],
    ]) {
      const found = inferJavaTests(files);
      expect(found.error).toContain('Klasa Node jest w pliku do edycji');
      expect(found.missingClass).toBeUndefined();
    }
  });

  it('see a whole class called from a method of the tests', () => {
    const array = file(
      'src/NumArray.java',
      'EDITABLE',
      'class NumArray { public NumArray(int[] n) {} public int sumRange(int l, int r) { return 0; } public void update(int i, int v) {} }',
    );
    const helped: TaskFile = {
      path: 'tests/PublicTests.java',
      type: 'VISIBLE_TEST',
      content:
        'import codelobby.testing.Cases; public class PublicTests { public static void main(String[] args) throws Exception { try (var tests = new Cases()) { basic(tests); } } static void basic(Cases tests) throws Exception { tests.calls("a", Arrays.asList(null, 3), List.of("NumArray", "sumRange"), List.of(List.of(new int[]{1, 2}), List.of(0, 1))); } }',
    };
    const found = inferJavaTests([array, helped]);
    expect(found.error).toBeUndefined();
    expect(found.method).toMatchObject({
      className: 'NumArray',
      methodName: 'new',
    });
  });

  it('find the class in a text split into names', () => {
    const cache = file(
      'src/LRUCache.java',
      'EDITABLE',
      'class LRUCache { public int get(int k) { return 0; } } class Node {}',
    );
    const body =
      'tests.calls("a", expected, List.of("LRUCache get get".split(" ")), given);';
    expect(inferJavaTests([cache, tests(body)]).method?.className).toBe(
      'LRUCache',
    );
  });

  it.each([
    'public static <Key extends Comparable<Key>> void sort(Key[] a) {}',
    'public static <Item> Item first(List<Item> a) { return null; }',
  ])('offer no class for a name that stands for any type: %s', (method) => {
    const found = inferJavaTests([
      solution('public class Solution { ' + method + ' }'),
      tests('tests.equal("a", null, null);'),
    ]);
    expect(found.error).toContain('Nie obsługujemy typu');
    expect(found.missingClass).toBeUndefined();
  });

  it('ask which method is the task’s when a static one may be only its help', () => {
    const both = solution(
      'public class Solution { public int[] reverse(int[] a) { return a; } public static void print(int[] a) {} public static final int X = 1; }',
    );
    const found = inferJavaTests([
      both,
      tests('tests.equal("a", new int[]{1}, new int[]{1});'),
    ]);
    expect(found.error).toBe('Wybierz metodę uczestnika z listy.');
    expect(found.methods).toHaveLength(2);
    const depth = solution(
      'public class Solution { public int depth(int[] a) { return 0; } public static int max(int a, int b) { return a; } }',
    );
    expect(
      inferJavaTests([depth, tests('tests.equal("a", 1, new int[]{1});')])
        .method?.methodName,
    ).toBe('depth');
  });

  it.each([
    [
      'Ulamek',
      'public record Ulamek(int l, int m) { public static int nwd(int a, int b) { return a; } }',
    ],
    [
      'Kolor',
      'public enum Kolor { A, B; public static int nwd(int a, int b) { return a; } }',
    ],
  ])('see the methods of a record and of an enum: %s', (name, code) => {
    const found = inferJavaTests([
      file('src/' + name + '.java', 'EDITABLE', code),
      tests('tests.equal("a", 4, 8, 12);'),
    ]);
    expect(found.error).toBeUndefined();
    expect(found.method?.methodName).toBe('nwd');
  });

  it.each(['Comparable[]', 'NavigableMap<Integer, Integer>', 'BitSet'])(
    'offer no class of its own for %s, which Java has',
    (type) => {
      const found = inferJavaTests([
        solution(
          'class Solution { public int f(' + type + ' a) { return 0; } }',
        ),
        tests('tests.equal("a", 0, null);'),
      ]);
      expect(found.error).toContain('Nie obsługujemy typu');
      expect(found.missingClass).toBeUndefined();
    },
  );

  it('ask for another name of a class called as one of Java’s', () => {
    const own = file(
      'src/LinkedList.java',
      'READ_ONLY',
      'public class LinkedList { public int head; }',
    );
    const code =
      'public class Solution { public static int length(LinkedList list) { return 0; } }';
    const body = tests('tests.equal("a", 0, new LinkedList());');
    expect(inferJavaTests([solution(code), own, body]).error).toContain(
      'MojaLinkedList',
    );
    expect(
      inferJavaTests([
        solution('import java.util.LinkedList; ' + code),
        own,
        body,
      ]).error,
    ).toBeUndefined();
  });

  it.each([
    ['public Konto(int s) {}', 'konstruktor bez parametrów'],
    ['public Konto(int s) {} Konto() {}', undefined],
    ['', undefined],
  ])('make objects of a class with „%s”', (constructors, problem) => {
    const { error } = inferJavaTests([
      file(
        'src/Konto.java',
        'EDITABLE',
        'public class Konto { ' +
          constructors +
          ' public int wplac(int k) { return k; } }',
      ),
      tests('tests.equal("a", 5, 5);'),
    ]);
    if (problem) expect(error).toContain(problem);
    else expect(error).toBeUndefined();
  });
});
