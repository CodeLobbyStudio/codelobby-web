import { describe, expect, it } from 'vitest';
import { analysis } from '../src/features/workspace/java/complete';
import { diagnose } from '../src/features/workspace/java/diagnostics';

/** Errors as "[underlined text] message". */
function errors(code: string) {
  return diagnose(code).map(
    ({ from, to, message }) => `[${code.slice(from, to)}] ${message}`,
  );
}

const method = (body: string) =>
  `import java.util.*;\n\npublic class Solution {\n    private int count;\n\n    public int solve(int[] nums, String text) {\n        List<Integer> list = new ArrayList<>();\n${body}\n        return 0;\n    }\n\n    private int helper(int value) {\n        return value * 2;\n    }\n}\n`;

describe('Java syntax errors', () => {
  it("reports a missing ';' right after the statement, as IntelliJ does", () => {
    const code = method('        int a = 5\n        int b = 6;');
    const [first] = diagnose(code);
    expect(first?.message).toBe("';' expected");
    expect(first?.from).toBe(code.indexOf('5\n') + 1);
    expect(
      errors(method('        System.out.println("x")\n        count++;')),
    ).toEqual(["[] ';' expected"]);
  });

  it('accepts statements continued on the next line', () => {
    expect(
      errors(
        method(
          '        int sum = count\n            + 5;\n        text.trim()\n            .length();',
        ),
      ),
    ).toEqual([]);
  });

  it('reports missing parentheses and braces', () => {
    expect(errors(method('        System.out.println(count;'))).toEqual([
      "[;] ',' or ')' expected",
    ]);
    expect(errors('public class Solution {\n    void f() {\n    }\n')).toEqual([
      "[] '}' expected",
    ]);
  });

  it('accepts modern Java: switch expressions, records, lambdas, generics', () => {
    const code = `import java.util.*;
import java.util.function.*;

public class Solution {
    record Point(int x, int y) {}
    enum Color { RED, GREEN }

    <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T item : items) if (item.compareTo(best) > 0) best = item;
        return best;
    }

    int solve(int[] nums, Map<String, List<Integer>> index) {
        int r = switch (nums.length) {
            case 0 -> 1;
            case 1, 2 -> {
                yield 2;
            }
            default -> 3;
        };
        Object o = "x";
        if (o instanceof String s && !s.isEmpty()) r += s.length();
        Function<Integer, Integer> twice = x -> x * 2;
        BiFunction<Integer, Integer, Integer> add = (a, b) -> a + b;
        int[][] grid = new int[3][];
        long big = 1L << 40 >>> 2;
        String text = """
            hello
            """;
        index.computeIfAbsent("a", k -> new ArrayList<>()).add(r >> 1);
        return twice.apply(add.apply(r, (int) big));
    }
}
`;
    expect(errors(code)).toEqual([]);
  });
});

describe('Java type and symbol errors', () => {
  it('reports incompatible types with the message IntelliJ uses', () => {
    expect(errors(method('        int a = new HashMap<>();'))).toEqual([
      "[HashMap<>] Incompatible types. Found: 'java.util.HashMap<java.lang.Object,java.lang.Object>', required: 'int'",
    ]);
    expect(errors(method('        String s = 5;'))).toEqual([
      "[5;] Incompatible types. Found: 'int', required: 'java.lang.String'",
    ]);
    expect(errors(method('        Long l = 5;'))).toEqual([
      "[5;] Incompatible types. Found: 'int', required: 'java.lang.Long'",
    ]);
  });

  it('accepts widening, boxing, constants and subtypes', () => {
    expect(
      errors(
        method(
          "        long a = 5;\n        double d = a;\n        Object o = 5;\n        Number n = 5;\n        char c = 65;\n        char e = 'a' + 1;\n        int x = 'a';\n        Integer i = 5;\n        int j = i;\n        Collection<Integer> ci = list;\n        Iterable<Integer> it = list;",
        ),
      ),
    ).toEqual([]);
  });

  it('marks unknown names, methods and types', () => {
    expect(errors(method('        int a = cuont + 1;'))).toEqual([
      "[cuont] Cannot resolve symbol 'cuont'",
    ]);
    expect(errors(method('        helpr(5);'))).toEqual([
      "[helpr] Cannot resolve method 'helpr' in 'Solution'",
    ]);
    expect(errors(method('        Strin s = "x";'))).toEqual([
      "[Strin] Cannot resolve symbol 'Strin'",
    ]);
    expect(errors(method('        text.lenght();'))).toEqual([
      "[lenght] Cannot resolve method 'lenght' in 'String'",
    ]);
    expect(diagnose(method('        int a = cuont;'))[0]?.style).toBe(
      'unresolved',
    );
  });

  it('marks classes used without an import', () => {
    expect(
      errors(
        'public class Solution {\n    List<String> names = new ArrayList<>();\n}\n',
      ),
    ).toEqual([
      "[List] Cannot resolve symbol 'List'",
      "[ArrayList] Cannot resolve symbol 'ArrayList'",
    ]);
  });

  it('checks argument counts, static context and checked exceptions', () => {
    expect(errors(method('        helper();'))).toEqual([
      '[()] Expected 1 argument but found 0',
    ]);
    expect(
      errors(
        'public class Solution {\n    int count;\n    void inst() {}\n    static void f() {\n        count++;\n        inst();\n    }\n}\n',
      ),
    ).toEqual([
      "[count] Non-static field 'count' cannot be referenced from a static context",
      "[inst] Non-static method 'inst()' cannot be referenced from a static context",
    ]);
    expect(errors(method('        Thread.sleep(10);'))).toEqual([
      '[sleep] Unhandled exception: java.lang.InterruptedException',
    ]);
    expect(
      errors(
        method(
          '        try {\n            Thread.sleep(10);\n        } catch (InterruptedException e) {\n            count++;\n        }',
        ),
      ),
    ).toEqual([]);
  });

  it('finds unreachable code, stray breaks, duplicates and missing returns', () => {
    expect(errors(method('        return 1;\n        count++;'))).toContain(
      '[count++;] Unreachable statement',
    );
    expect(errors(method('        break;'))).toContain(
      "[break;] 'break' outside of switch or loop",
    );
    expect(errors(method('        int a = 1;\n        int a = 2;'))).toEqual([
      "[a] Variable 'a' is already defined in the scope",
    ]);
    expect(
      errors(
        'public class Solution {\n    int f(int a) {\n        if (a > 0) {\n            return 1;\n        }\n    }\n}\n',
      ),
    ).toEqual(['[}] Missing return statement']);
    expect(
      errors(
        'public class Solution {\n    int f(int a) {\n        if (a > 0) return 1;\n        else return 2;\n    }\n    int g() {\n        while (true) {}\n    }\n}\n',
      ),
    ).toEqual([]);
  });
});

/** Cases checked against IntelliJ IDEA 2025.3 (its own highlighting, ranges included). */
describe('Java errors as IntelliJ reports them', () => {
  const body = (b: string) =>
    `import java.util.*;\n\npublic class Solution {\n    private int count;\n    private final List<String> names = new ArrayList<>();\n    static final int MAX = 10;\n\n    public int solve(int[] nums, String text) {\n        List<Integer> list = new ArrayList<>();\n${b}\n        return 0;\n    }\n\n    private int helper(int value) {\n        return value * 2;\n    }\n\n    void run() {\n    }\n}\n`;

  it('marks the place of a missing token like IntelliJ', () => {
    expect(
      errors(body('        if count > 0 {\n            count++;\n        }')),
    ).toEqual(["[ ] '(' expected", '[count > 0] Not a statement']);
    expect(errors(body('        int a = (count + 1));'))).toEqual([
      "[)] ';' expected",
      '[)] Unexpected token',
    ]);
    expect(errors(body('        int a = count > 0 ? 1;'))).toEqual([
      "[;] ':' expected",
    ]);
    expect(errors(body('        count + 1;'))).toEqual([
      '[count + 1;] Not a statement',
    ]);
  });

  it('reports literals the compiler rejects', () => {
    expect(errors(body('        String s = "abc;\n        count++;'))).toEqual([
      '["abc;] Line end not allowed in string literals',
    ]);
    expect(errors(body("        char c = '';"))).toEqual([
      "[''] Empty character literal",
    ]);
    expect(errors(body('        int x = 3000000000;'))).toEqual([
      '[3000000000] Integer number too large',
    ]);
  });

  it('accepts hex, octal and binary literals that fit in 32 or 64 bits', () => {
    expect(
      errors(
        body(
          '        int a = 0x9E3779B9, b = 0xFFFF_FFFF, c = 037777777777, d = 0b1000_0000_0000_0000_0000_0000_0000_0000;\n' +
            '        long e = 0xFFFFFFFFFFFFFFFFL, f = 0x8000000000000000L;',
        ),
      ),
    ).toEqual([]);
    expect(errors(body('        int x = 0x1_0000_0000;'))).toEqual([
      '[0x1_0000_0000] Integer number too large',
    ]);
    expect(errors(body('        long y = 0x1_0000_0000_0000_0000L;'))).toEqual([
      '[0x1_0000_0000_0000_0000L] Integer number too large',
    ]);
  });

  it('checks conditions, finals and values', () => {
    expect(errors(body('        if (count) {\n        }'))).toEqual([
      "[count] Incompatible types. Found: 'int', required: 'boolean'",
    ]);
    expect(errors(body('        MAX = 5;'))).toEqual([
      "[MAX] Cannot assign a value to final variable 'MAX'",
    ]);
    expect(errors(body('        int a = run();'))).toEqual([
      "[run] Incompatible types. Found: 'void', required: 'int'",
    ]);
    expect(
      errors(body('        long big = 5L;\n        int a = big;')),
    ).toEqual(["[big] Incompatible types. Found: 'long', required: 'int'"]);
    expect(
      errors(body('        int sum = list.stream().findFirst();')),
    ).toEqual([
      "[findFirst] Incompatible types. Found: 'java.util.Optional<java.lang.Integer>', required: 'int'",
    ]);
    expect(
      errors(body('        List<String> s = new ArrayList<Integer>();')),
    ).toEqual([
      "[ArrayList<Integer>] Incompatible types. Found: 'java.util.ArrayList<java.lang.Integer>', required: 'java.util.List<java.lang.String>'",
    ]);
  });

  it('checks calls like IntelliJ', () => {
    expect(errors(body('        Math.max("a", 1);'))).toEqual([
      `[("a", 1)] Cannot resolve method 'max(String, int)'`,
    ]);
    expect(errors(body('        list.add("x");'))).toEqual([
      `[("x")] 'add(java.lang.Integer)' in 'java.util.List' cannot be applied to '(java.lang.String)'`,
    ]);
    expect(errors(body('        System.out.println(run());'))).toEqual([
      "[(run())] Cannot resolve method 'println(void)'",
    ]);
    expect(errors(body('        int n = nums.size();'))).toEqual([
      "[size] Cannot resolve method 'size()'",
    ]);
  });

  it('checks flow, declarations and annotations', () => {
    expect(
      errors(
        body(
          '        int a;\n        if (count > 0) {\n            a = 1;\n        }\n        count = a;',
        ),
      ),
    ).toEqual(["[a] Variable 'a' might not have been initialized"]);
    expect(
      errors(
        body(
          '        while (true) {\n            count++;\n        }\n        count--;',
        ),
      ),
    ).toEqual(['[count--;] Unreachable statement']);
    expect(
      errors(
        'public class Solution {\n    @Override\n    public String toStrin() {\n        return "";\n    }\n}\n',
      ),
    ).toEqual([
      '[@Override] Method does not override method from its superclass',
    ]);
    expect(
      errors('import java.util.Lisst;\n\npublic class Solution {\n}\n'),
    ).toEqual(["[Lisst] Cannot resolve symbol 'Lisst'"]);
    expect(
      errors(
        'public class Solution {\n    void f() {\n    }\n\n    void f() {\n    }\n}\n',
      ),
    ).toEqual([
      "[void f()] 'f()' is already defined in 'Solution'",
      "[void f()] 'f()' is already defined in 'Solution'",
    ]);
  });

  it('accepts switch rules on enum constants', () => {
    expect(
      errors(
        'class A {\n    enum Dir { UP, DOWN }\n    int move(Dir d) {\n        return switch (d) {\n            case UP -> 1;\n            case DOWN -> -1;\n        };\n    }\n}\n',
      ),
    ).toEqual([]);
  });
});

describe('Java that the compiler refuses', () => {
  const inClass = (code: string) =>
    `import java.util.*; public class Solution { ${code} }`;

  it.each([
    [
      'List<String> f() { return List.of(1, 2); }',
      "[of] Incompatible types. Found: 'java.util.List<java.lang.Integer>', required: 'java.util.List<java.lang.String>'",
    ],
    [
      'int f(Object o) { return switch (o) { case Integer i when j > 0 -> i; default -> 0; }; }',
      "[j] Cannot resolve symbol 'j'",
    ],
    [
      'int f(Object o) { if (o instanceof String s) { return s.length(); } return s.length(); }',
      "[s] Cannot resolve symbol 's'",
    ],
    [
      'void f(boolean b) { final int n; n = 1; if (b) { n = 2; } }',
      "[n] Cannot assign a value to final variable 'n'",
    ],
    [
      'Comparator<Integer> c = (a, b) -> a.foo(b);',
      "[foo] Cannot resolve method 'foo' in 'Integer'",
    ],
    [
      'void f(List<String> l) { l.stream().map(s -> s.length()).forEach(n -> n.trim()); }',
      "[trim] Cannot resolve method 'trim' in 'Integer'",
    ],
    [
      'enum E { A { int g() { return missing; } }; int g() { return 0; } }',
      "[missing] Cannot resolve symbol 'missing'",
    ],
    [
      'Iterator<Integer> it() { return new Iterator<>() { int i; public boolean hasNext() { return ii > 0; } public Integer next() { return i; } }; }',
      "[ii] Cannot resolve symbol 'ii'",
    ],
    ['int f(int a) { while (a > 0) { a--; } }', '[}] Missing return statement'],
  ])('reports the one error of %s', (code, error) => {
    expect(errors(inClass(code))).toEqual([error]);
  });
});

describe('a public class and the name of its file', () => {
  const marked = (code: string, file?: string) =>
    diagnose(code, [], file).map(
      ({ from, to, message }) => `[${code.slice(from, to)}] ${message}`,
    );

  it('are the same, or the heading of the class is marked as IntelliJ does', () => {
    const code =
      'import java.util.List;\n\npublic final class Kalkulator implements Runnable {\n    public void run() {}\n}\n';
    expect(marked(code, 'Solution.java')).toEqual([
      "[public final class Kalkulator implements Runnable] Class 'Kalkulator' is public, should be declared in a file named 'Kalkulator.java'",
    ]);
    expect(marked(code, 'Kalkulator.java')).toEqual([]);
    expect(marked(code)).toEqual([]);
  });

  it('may differ for a class that is not public, and for one inside another', () => {
    expect(
      marked(
        'class Pomoc { public static class Para {} }\nenum Kolor { A }\n',
        'Solution.java',
      ),
    ).toEqual([]);
  });
});

describe('correct programs that were marked red', () => {
  const inFiles = (code: string, ...others: string[]) =>
    diagnose(code, others.map(analysis)).map(({ message }) => message);

  it.each([
    [
      'a text that ends with a backslash',
      'class A { String f(String path) { char c = \'\\\\\'; return path.replace("\\\\", "/") + "C:\\\\" + c; } }',
    ],
    [
      'a constructor that says what it throws',
      'import java.io.*; class A { final String first; A(String path) throws IOException, InterruptedException { BufferedReader in = new BufferedReader(new FileReader(path)); first = in.readLine(); Thread.sleep(10); } }',
    ],
    [
      'an element taken from a list by its value',
      'import java.util.*; class A { void f(ArrayList<Integer> list) { boolean gone = list.remove(Integer.valueOf(3)); if (list.remove(Integer.valueOf(4))) System.out.println(gone); int first = list.remove(0); } }',
    ],
    [
      'the larger of a Long and an int',
      'import java.util.*; class A { void g(Map<String, Long> best, String name, int score) { best.put(name, Math.max(best.getOrDefault(name, 0L), score)); } }',
    ],
    [
      'the accessor of a record written out',
      'record Scores(int[] values) { @Override public int[] values() { return values.clone(); } }',
    ],
    [
      'the numbers a Random gives between two bounds',
      'import java.util.*; import java.util.concurrent.*; class A { int f() { Random r = new Random(); double d = r.nextDouble(0, 1); long l = r.nextLong(10); return r.nextInt(1, 7) + ThreadLocalRandom.current().nextInt(1, 7); } }',
    ],
    [
      'a value counted up after it was given',
      'class A { int f() { int n; n = 5; n += 2; int k; k = 3; k <<= 1; return n + k; } }',
    ],
    [
      'a value given in a condition',
      'class A { int f(String s) { int n; if (s == null || (n = s.length()) == 0) return 0; return n; } int g(String s) { int n; if (s != null && (n = s.length()) > 0) return n; return 0; } }',
    ],
    [
      'a value given in the body and read by the next step',
      'class A { static class N { N next; } void f(N head) { for (N p = head, q; p != null; p = q) { q = p.next; } N x; for (N p = head; p != null; p = x) x = p.next; } }',
    ],
    [
      'a value given before a loop without a condition is left',
      'class A { int f(int[] t) { int r; outer: for (int i = 0; ; i++) { for (int k = 0; k < i; k++) if (t[k] == 2) { r = k; break outer; } } return r; } }',
    ],
    [
      'a statement with a label left by break',
      'class A { int f(int[] t) { int r = 0; search: { for (int x : t) if (x > 3) { r = x; break search; } r = -1; } a: try { if (r > 2) break a; r++; } finally { r++; } b: if (r > 0) { if (r == 5) break b; r--; } return r; } }',
    ],
    [
      'a negative label after other statements',
      "class A { int f(int n) { switch (n) { case 'a': n++; case -1: if (n == 2) n++; break; default: return 0; } return n; } }",
    ],
    [
      'a shift that is an assignment',
      'class A { int f(int a, int b) { if ((a >>= 3) > 0 && (b >>>= 2) > 0) return a; return b; } }',
    ],
    [
      'an array of a generic type made by a reference',
      'import java.util.*; class A { void f(List<List<String>> l) { List<?>[] a = l.stream().toArray(List<?>[]::new); } }',
    ],
    [
      'numbers in hex that fit',
      'class A { char c = 0xffff; short s = 0x7f; byte b = 0x7f; int neg = 0xFFFFFFFF; }',
    ],
    [
      'a cast before a sign',
      'class A { int f(long pos, double d) { int off = (int) -pos; char ch = (char) -off; return (int) -d + off; } }',
    ],
    [
      'a variable beside a final one',
      'class A { int f(int n) { final int c; long nanos = n; while (n-- > 0) { nanos = nanos - 1; } c = 4; return (int) nanos + c; } }',
    ],
    [
      'classes of one name in two methods',
      'import java.util.function.*; class A { Supplier<String> a() { class Op implements Supplier<String> { public String get() { return "a"; } } return new Op(); } Runnable b() { class Op implements Runnable { public void run() {} } return new Op(); } int c() { record P(int x) {} return new P(1).x(); } int d() { record P(String s) {} return new P("a").s().length(); } int e() { class Q { int n = 3; int twice() { return n * 2; } } return new Q().twice(); } int f() { class Q { String n = ""; int size() { return n.length(); } } return new Q().size(); } }',
    ],
    [
      'a class of the method after an annotation or final',
      'class A { int a() { @SuppressWarnings("unchecked") class B { int v() { return 1; } } return new B().v(); } int b() { final class C { int v() { return 1; } } return new C().v(); } }',
    ],
    [
      'a variable called record',
      'import java.util.*; class A { int f() { List<String> record = new ArrayList<>(); record.add("a"); if (record.isEmpty()) { return 0; } int r; r = 3; { r++; } return r; } }',
    ],
    [
      'what a wildcard stands for',
      'class A { interface Shape { double area(); } static class Box<T extends Shape> { T item; T get() { return item; } } double f(Box<?> b) { return b.get().area() + b.item.area(); } }',
    ],
    [
      'nested classes whose names end alike',
      'class A { static class BigTask { static class Of { String go() { return ""; } } } static class Task { static class Of { int go() { return 1; } } } int f() { return new Task.Of().go(); } }',
    ],
    [
      'a class of a package the editor has no list of',
      'import java.sql.Date; import java.util.*; class A { Date d = Date.valueOf("2024-01-01"); void f() { List<Date> l = new ArrayList<>(); l.add(d); } }',
    ],
    [
      'a parent known by its name only',
      'import java.net.*; class A extends URLStreamHandler { protected URLConnection openConnection(URL u) { return null; } void f() { this.setURL(null, "", "", 1, "", "", "", "", ""); } }',
    ],
    [
      "the person's own List beside the JDK's",
      'import java.util.ArrayList; class List { int size; void add(int v) { size++; } } class A { int f() { ArrayList<String> y = new ArrayList<>(); y.addAll(java.util.List.of("a")); for (String s : y) System.out.println(s); List own = new List(); own.add(3); return own.size + y.stream().mapToInt(String::length).sum(); } }',
    ],
    [
      'what every enum of the JDK has',
      'import java.time.*; import java.math.*; import java.util.concurrent.*; class A { String f(DayOfWeek d) { for (RoundingMode r : RoundingMode.values()) System.out.println(r.name() + r.ordinal()); TimeUnit t = TimeUnit.valueOf("DAYS"); int c = d.compareTo(DayOfWeek.MONDAY); return d.name().toLowerCase() + t.name() + c + d.getValue(); } }',
    ],
    [
      'a class called as a type variable of the JDK is',
      'import java.util.*; import java.util.stream.*; class A { List<String> f(List<String> l) { return l.stream().collect(Collector.of(ArrayList::new, List::add, (a, b) -> { a.addAll(b); return a; })); } }',
    ],
  ])('have no marks: %s', (_what, code) => {
    expect(inFiles(code)).toEqual([]);
  });

  it("take the project's own class before one of the JDK with its name", () => {
    const own =
      'public class Stack { private int size; public void push(int v) { size++; } }';
    expect(
      inFiles(
        'public class Solution { void f() { Stack s = new Stack(); s.push(1); } }',
        own,
      ),
    ).toEqual([]);
  });

  it('still mark a value that may be missing', () => {
    const missing = (body: string) => inFiles(`class A { ${body} }`);
    for (const body of [
      'int f(boolean c) { int n; if (c) n = 1; return n; }',
      'int f(int k) { int n; while (k > 0) { n = k; k--; } return n; }',
      'int f(String s) { int n; if (s != null && (n = s.length()) > 0) f(s); return n; }',
      'void f() { int q; for (int i = 0; i < 3; i = q) { if (i > 1) q = 2; } }',
      'void f() { int z; z += 1; }',
      'int f() { int x; for (int i = 0; ; i++) { if (i > 3) break; } return x; }',
    ])
      expect(missing(body)).toEqual([
        expect.stringMatching(/^Variable '.' might not have been initialized$/),
      ]);
  });

  it('still mark a text that is not closed, and what only looks like an accessor', () => {
    expect(inFiles('class A { String s = "abc\\";\n}')).toContain(
      'Line end not allowed in string literals',
    );
    expect(
      inFiles('record P(int x) { @Override public int y() { return x; } }'),
    ).toEqual(['Method does not override method from its superclass']);
  });

  it('tell apart classes of one name written in several files', () => {
    const outer = 'public class Node { int id; Node next; }';
    const graph =
      'public class Graph { static class Node { String label; java.util.List<Node> near; } Node start = new Node(); String f() { return start.near.get(0).label; } }';
    expect(inFiles(graph, outer)).toEqual([]);
    expect(
      inFiles(
        'class Use { Node n; int f(Graph g) { Graph.Node m = g.start; return n.next.id + g.start.label.length() + m.near.size(); } }',
        outer,
        graph,
      ),
    ).toEqual([]);
    const pair = [
      'class A { record R(int n) {} static R make() { return new R(1); } A(java.util.List<R> all) {} }',
      'class B { record R(String s) {} static R make() { return new R("a"); } }',
    ];
    expect(
      inFiles(
        'import java.util.List; class C { int f() { var a = A.make(); new A(List.of(new A.R(2))); return a.n() + B.make().s().length(); } }',
        ...pair,
      ),
    ).toEqual([]);
    expect(
      inFiles('class C { Object f() { return A.make().s(); } }', ...pair),
    ).toEqual(["Cannot resolve method 's' in 'R'"]);
    // What a parent declares is seen in the child; a class of the JDK where only another file has one.
    expect(
      inFiles(
        'class Child extends Base { Options mine = new Options(); int f() { return mine.level + options.level; } }',
        'class Other { static class Options { String text; } }',
        'class Base { static class Options { int level; } Options options; }',
      ),
    ).toEqual([]);
    expect(
      inFiles(
        'import java.util.*; import java.util.Map.Entry; class M { int f(Map<String, Integer> m) { int s = 0; for (Entry<String, Integer> e : m.entrySet()) s += e.getValue(); return s; } }',
        'class Table<K, V> { static class Entry<K, V> { K key; } }',
      ),
    ).toEqual([]);
  });

  it("read a name with the project's package before it", () => {
    expect(
      inFiles(
        'class M { int f(Object o) { pl.a.Point p = new pl.a.Point(); return o instanceof pl.a.Point ? p.x : pl.a.Point.count(); } }',
        'package pl.a; public class Point { public int x; public static int count() { return 1; } }',
      ),
    ).toEqual([]);
  });

  const lambdas = (body: string) =>
    inFiles(
      `import java.io.*; import java.nio.file.*; import java.util.*; import java.util.concurrent.*; class L { ${body} }`,
    );

  it.each([
    'Callable<String> c = () -> Files.readString(Path.of("a"));',
    'void f(ExecutorService e, Path p) { e.submit(() -> Files.readString(p)); e.submit(() -> { Thread.sleep(1); return null; }); e.submit(() -> { while (true) { Thread.sleep(1); } }); }',
    'interface Act { void run() throws IOException; } static void go(Act a) {} void f(Path p) { go(() -> Files.delete(p)); Act a = () -> Files.delete(p); }',
    'Runnable r = () -> { try { Thread.sleep(1); } catch (InterruptedException e) { } };',
    'Runnable r = () -> { new Object() { void g() throws InterruptedException { Thread.sleep(1); } }; };',
    'void f(Path p) { unknown(() -> Files.delete(p)); }'.replace(
      'unknown',
      'this.<Object>known',
    ) + ' <T> void known(T t) {}',
  ])('let a lambda throw what its function may: %s', (body) => {
    expect(lambdas(body)).toEqual([]);
  });

  it.each([
    ['void f() { new Thread(() -> { Thread.sleep(1); }).start(); }', 1],
    ['void f() throws Exception { Runnable r = () -> Thread.sleep(1); }', 1],
    [
      'void f(ExecutorService e) throws Exception { e.submit(() -> { Thread.sleep(1); }); e.execute(() -> Thread.sleep(1)); }',
      2,
    ],
    [
      'void f() { try { Runnable r = () -> { Thread.sleep(1); }; } catch (Exception e) { } }',
      1,
    ],
  ] as const)('mark what a lambda may not throw: %s', (body, times) => {
    expect(lambdas(body)).toEqual(
      Array.from(
        { length: times },
        () => 'Unhandled exception: java.lang.InterruptedException',
      ),
    );
  });

  it('let a record change its components before they are kept', () => {
    expect(
      inFiles(
        'record R(int a, String b) { private static final int MAX = 3; public R { a = Math.max(a, MAX); b = b.trim(); } R(@java.lang.SuppressWarnings("x") int c) { this(c, ""); } }',
      ),
    ).toEqual([]);
  });
});

describe('A value that is missing', () => {
  /** What is missing is marked after the word before it: only what is said matters here. */
  const said = (list: string[]) =>
    list.map((error) => error.replace(/^\[.{0,2}\] (?=.* expected$)/, ''));
  const inside = (body: string) =>
    said(
      errors(
        `class A {\n    void f(int[] t, String s) {\n        ${body}\n    }\n\n    void g() {\n    }\n}\n`,
      ),
    );

  // Each as the parser of IntelliJ says it.
  it.each([
    ['int day = ;', ['Expression expected']],
    ['int v = 3 * * 2;', ['Expression expected']],
    ['int u = 1; u += += 2;', ['Expression expected']],
    ['int q = 1 > 0 ? 1 : ;', ['Expression expected']],
    ['for (int q : ) { }', ['Expression expected']],
    ['for (int i = ; i < 3; i++) { }', ['Expression expected']],
    ['Runnable r = () -> ;', ["'{' expected"]],
    ['throw ;', ['Expression expected']],
    ['assert ;', ['Boolean expression expected']],
    ['int k = t[];', ['Expression expected', '[]] Unexpected token']],
    ['int[] a = {1 2};', ["',' expected"]],
    ['int[] a = {1, >= 1};', ["'}' expected", '[>=] Unexpected token']],
    ['java.util.List<> l = null;', ['Identifier expected']],
    [
      'boolean m = = false;',
      [
        'Expression expected',
        '[=] Unexpected token',
        '[false;] Not a statement',
      ],
    ],
    ['= 4;', ['[=] Unexpected token', '[4;] Not a statement']],
  ])('%s', (body, expected) => {
    expect(inside(body)).toEqual(expected);
  });

  it('is not seen where nothing is missing', () => {
    for (const body of [
      'int[] a = {}; int[] b = {,}; int[][] c = {{1, 2,}, {},};',
      'int x = 2 - - 1; int y = 3 + + 1; boolean z = !!true;',
      'java.util.function.IntFunction<String[]> r = String[]::new; Class<?> k = String[][].class; Class<?> e = java.util.Map.Entry[].class;',
      'int l = "a,b".split(",")[0].length(); int e = new int[]{1, 2}[0]; char c = 1; t[c]++; Integer w = 1; t[w]--;',
      'for (;;) { break; }',
      'java.util.List<String> l = new java.util.ArrayList<>();',
    ])
      expect(inside(body)).toEqual([]);
  });

  it('takes only an array and an int in brackets', () => {
    expect(inside('char c = s[0];')).toEqual([
      "[s] Array type expected; found: 'java.lang.String'",
    ]);
    expect(inside('t[2.5] = 1; int[] n = new int[s];')).toEqual([
      "[2.5] Incompatible types. Found: 'double', required: 'int'",
      "[s] Incompatible types. Found: 'java.lang.String', required: 'int'",
    ]);
  });

  it('marks a modifier written twice and a parent that is not named', () => {
    expect(errors('class A {\n    public public int a;\n}\n')).toEqual([
      "[public] Repeated modifier 'public'",
    ]);
    expect(said(errors('class A extends extends Thread {\n}\n'))).toEqual([
      'Identifier expected',
    ]);
  });
});

describe('A method left without a body', () => {
  const imports = 'import java.util.*;\nimport java.util.function.*;\n';

  it.each([
    [
      'class A implements Comparable<A> { }',
      "[class A implements Comparable<A>] Class 'A' must either be declared abstract or implement abstract method 'compareTo(T)' in 'Comparable'",
    ],
    [
      'interface Shape { double area(); }\n@Deprecated final class Square implements Shape { public double area(int k) { return 0; } }',
      "[final class Square implements Shape] Class 'Square' must either be declared abstract or implement abstract method 'area()' in 'Shape'",
    ],
    [
      'class B { Runnable r = new Runnable() { }; }',
      "[Runnable] Class 'Anonymous class derived from Runnable' must implement abstract method 'run()' in 'Runnable'",
    ],
    [
      'enum Op implements IntBinaryOperator { PLUS { public int applyAsInt(int a, int b) { return a + b; } }, TIMES { public int applyAsInt(int a, char b) { return a; } } }',
      "[TIMES] Enum constant 'TIMES' must implement abstract method 'applyAsInt(int, int)' in 'IntBinaryOperator'",
    ],
    [
      'record P(int x) implements Supplier<Integer> { }',
      "[record P(int x) implements Supplier<Integer>] Class 'P' must implement abstract method 'get()' in 'Supplier'",
    ],
  ])('%s', (code, expected) => {
    expect(errors(imports + code)).toContain(expected);
  });

  it('is not seen where it has one', () => {
    for (const code of [
      'class A implements Comparable<A> { public int compareTo(A o) { return 0; } }',
      'class A implements Comparator { public int compare(Object a, Object b) { return 0; } }',
      'class A<T> implements Function<List<T>, T[]> { public T[] apply(List<T> l) { return null; } }',
      'interface S { double area(); }\nabstract class Base implements S { abstract static class In { abstract void f(); } }\nclass C extends Base { public double area() { return 1; } }',
      'interface Named { String name(); }\nenum E implements Named { X }\nrecord R(String name) implements Named { }',
      'enum Op { PLUS { int go() { return 1; } }; abstract int go(); }',
      'class L extends AbstractList<String> { public String get(int i) { return ""; } public int size() { return 0; } }',
      'class M extends ArrayList<String> implements List<String> { }',
      'class I implements Iterator<Integer> { public boolean hasNext() { return false; } public Integer next() { return 1; } }',
      'class V { void f() { abstract class Local { abstract void g(); } new Local() { void g() { } }.g(); } }',
    ])
      expect(errors(imports + code)).toEqual([]);
  });
});

describe('A name used for what it is not', () => {
  const inside = (body: string) =>
    errors(
      `import java.util.*;\nclass A {\n    void f(int n, String s) {\n        ${body}\n    }\n}\n`,
    );

  it('marks a class where a value should be', () => {
    expect(inside('while (Scanner > 0) { }')).toContain(
      '[Scanner] Expression expected',
    );
    expect(inside('int x = Math.max(n, Integer.MAX_VALUE);')).toEqual([]);
  });

  it('marks a method reference to nothing', () => {
    expect(
      inside('Comparator<String> c = Comparator.comparing(String::lenght);'),
    ).toEqual(["[lenght] Cannot resolve method 'lenght'"]);
    expect(
      inside(
        'Comparator<String> c = Comparator.comparing(String::length); Runnable r = s::length; List.of(1).forEach(System.out::println); Runnable q = this::hashCode;',
      ),
    ).toEqual([]);
  });

  it('marks what is no statement, whatever it ends with', () => {
    expect(inside('n + s.length();')).toEqual([
      '[n + s.length();] Not a statement',
    ]);
    expect(inside('for (int i = 0; i < n; i + 1) { }')).toEqual([
      '[i + 1] Not a statement',
    ]);
    expect(
      inside(
        'for (n = 1, s = ""; n < 5; n++, s.trim()) { } List.<String>of(); new Thread(() -> { }).start(); s.trim();',
      ),
    ).toEqual([]);
  });

  it('knows the class nested in a record from its header on', () => {
    const record =
      'package lobby;\nimport java.util.List;\nrecord Details(List<Task> tasks) {\n    record Task(int id) { }\n}\n';
    const other = analysis('package task;\npublic class Task { }\n');
    expect(diagnose(record, [other])).toEqual([]);
  });
});
