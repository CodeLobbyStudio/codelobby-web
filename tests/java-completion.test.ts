import { describe, expect, it } from 'vitest';
import {
  analysis,
  complete,
  signatureAt,
  type CompletionResult,
} from '../src/features/workspace/java/complete';
import { semanticTokens } from '../src/features/workspace/java/semantic';
import { suggestNames } from '../src/features/workspace/java/names';
import { parseType } from '../src/features/workspace/java/types';

/** Completion at the "|" in code. */
function at(code: string): CompletionResult {
  const offset = code.indexOf('|');
  return complete(code.replace('|', ''), offset);
}

/** Labels in the order the editor shows them. */
function labels(code: string) {
  return [...at(code).items].map(({ label, tail }) => label + (tail ?? ''));
}

function item(code: string, label: string) {
  const found = at(code).items.find((candidate) => candidate.label === label);
  if (!found)
    throw new Error(`No ${label} in ${labels(code).slice(0, 20).join(', ')}`);
  return found;
}

const inClass = (body: string, header = 'public class Solution') =>
  `import java.util.*;\nimport java.util.stream.*;\n\n${header} {\n${body}\n}\n`;
const inMethod = (body: string) =>
  inClass(
    `    private int count;\n    static final int MAX = 10;\n\n    public int solve(int[] nums, String text) {\n` +
      `        List<String> words = new ArrayList<>();\n        Map<String, List<Integer>> index = new HashMap<>();\n${body}\n        return 0;\n    }\n`,
  );

describe('Java completion: keywords by context', () => {
  it('offers modifiers and class-body templates after "p" in a class body', () => {
    const result = labels(inClass('    p|'));
    // As IntelliJ: the keywords, the members to generate, then the live templates.
    expect(result.slice(0, 4)).toEqual([
      'private',
      'protected',
      'public',
      'protected Object clone() {...}',
    ]);
    expect(result.slice(-5)).toEqual(['prsf', 'psf', 'psfi', 'psfs', 'psvm']);
    expect(at(inClass('    p|')).context).toBe('classBody');
  });

  it('drops the other access modifiers once one is written', () => {
    const result = labels(inClass('    public st|'));
    expect(result).toContain('static');
    expect(result).not.toContain('private');
  });

  it('offers statement keywords only where statements start', () => {
    const statement = labels(inMethod('        |'));
    expect(statement).toEqual(
      expect.arrayContaining([
        'for',
        'if',
        'while',
        'return',
        'var',
        'int',
        'final',
        'try',
      ]),
    );
    expect(statement).not.toContain('public');
    const expression = labels(inMethod('        int x = |'));
    expect(expression).toEqual(expect.arrayContaining(['new', 'null']));
    expect(expression).not.toContain('for');
  });

  it('offers else after an if block and catch/finally after try', () => {
    expect(labels(inMethod('        if (count > 0) {\n        } el|'))[0]).toBe(
      'else',
    );
    expect(labels(inMethod('        try {\n        } |'))).toEqual(
      expect.arrayContaining(['catch', 'finally']),
    );
  });

  it('offers break and continue only inside loops', () => {
    expect(
      labels(
        inMethod(
          '        for (int i = 0; i < 3; i++) {\n            br|\n        }',
        ),
      ),
    ).toContain('break');
    expect(labels(inMethod('        br|'))).not.toContain('break');
  });

  it('inserts parentheses for if and a semicolon-free return in non-void methods', () => {
    expect(item(inMethod('        if|'), 'if').insert).toBe('if ($0)');
    expect(item(inMethod('        ret|'), 'return').insert).toBe('return ');
    expect(
      item(inClass('    void f() {\n        ret|\n    }'), 'return').insert,
    ).toBe('return;');
  });

  it('hides instance members in static methods', () => {
    const result = labels(
      inClass(
        '    int value;\n    static void f() {\n        |\n    }\n    void g() {}',
      ),
    );
    // IntelliJ still offers the this and super keywords there.
    expect(result).toContain('this');
    expect(result).not.toContain('value');
    expect(result).not.toContain('g()');
    expect(result).toContain('f()');
  });

  it('offers only instanceof right after an expression', () => {
    expect(labels(inMethod('        if (text ins|'))).toEqual(['instanceof']);
  });
});

describe('Java completion: members of the qualifier type', () => {
  it('knows generic collections and substitutes their type arguments', () => {
    const result = labels(inMethod('        index.get("a").|'));
    expect(result).toEqual(
      expect.arrayContaining([
        'add(Integer e)',
        'get(int index)',
        'size()',
        'stream()',
      ]),
    );
    expect(item(inMethod('        index.get("a").|'), 'get').type).toBe(
      'Integer',
    );
  });

  it('puts java.lang.Object methods last', () => {
    const result = labels(inMethod('        text.|'));
    expect(result.indexOf('toUpperCase()')).toBeLessThan(
      result.indexOf('getClass()'),
    );
    expect(result).not.toContain('valueOf(int i)');
  });

  it('shows static members on a class name', () => {
    const result = labels(inMethod('        Math.|'));
    expect(result).toEqual(
      expect.arrayContaining([
        'max(int a, int b)',
        'abs(int a)',
        'PI ( = 3.141592653589793)',
        'class',
      ]),
    );
    expect(labels(inMethod('        Integer.MA|'))).toContain(
      'MAX_VALUE ( = 0x7fffffff)',
    );
  });

  it('offers length and clone on arrays', () => {
    expect(labels(inMethod('        nums.|'))).toEqual(
      expect.arrayContaining(['length', 'clone()']),
    );
    expect(
      item(
        inMethod('        int[][] grid = new int[2][2];\n        grid[0].|'),
        'length',
      ).type,
    ).toBe('int');
  });

  it('follows chains, for-each variables and var', () => {
    expect(
      item(
        inMethod(
          '        for (Map.Entry<String, List<Integer>> e : index.entrySet()) {\n            e.getValue().|',
        ),
        'get',
      ).type,
    ).toBe('Integer');
    expect(
      labels(
        inMethod(
          '        for (var e : index.entrySet()) {\n            e.getKey().len|',
        ),
      ),
    ).toContain('length()');
    expect(
      item(
        inMethod(
          '        var memo = new HashMap<Integer, Long>();\n        memo.get(1).|',
        ),
        'longValue',
      ).type,
    ).toBe('long');
    expect(
      labels(
        inMethod(
          '        Deque<Integer> dq = new ArrayDeque<>();\n        dq.peekFirst().|',
        ),
      ),
    ).toContain('intValue()');
  });

  it('infers lambda parameters from the called method', () => {
    expect(labels(inMethod('        words.forEach(w -> w.|'))).toContain(
      'length()',
    );
    expect(labels(inMethod('        index.forEach((k, v) -> v.|'))).toContain(
      'size()',
    );
    expect(
      labels(
        inMethod(
          '        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a.|',
        ),
      ),
    ).toContain('length');
    expect(
      labels(inMethod('        words.sort(Comparator.comparing(w -> w.|')),
    ).toContain('length()');
    expect(
      labels(
        inMethod(
          '        words.stream().collect(Collectors.groupingBy(w -> w.|',
        ),
      ),
    ).toContain('length()');
  });

  it('infers stream element types through map, method references and boxed', () => {
    expect(
      labels(
        inMethod('        words.stream().map(String::length).filter(n -> n.|'),
      ),
    ).toContain('intValue()');
    expect(
      labels(inMethod('        IntStream.range(0, 5).boxed().|')),
    ).toContain('collect(Collector<? super Integer, A, R> collector)');
    expect(
      item(inMethod('        Arrays.asList(1, 2, 3).get(0).|'), 'intValue')
        .type,
    ).toBe('int');
  });

  it("knows the file's own classes, records, enums and this", () => {
    const node = inClass(
      '    static class Node {\n        int val;\n        Node next;\n    }\n    void f(Node head) {\n        head.next.|\n    }',
    );
    expect(labels(node)).toEqual(expect.arrayContaining(['next', 'val']));
    expect(
      labels(
        inClass(
          '    record Point(int x, int y) {}\n    void f(Point p) {\n        p.|\n    }',
        ),
      ),
    ).toEqual(expect.arrayContaining(['x()', 'y()']));
    expect(
      labels(
        inClass(
          '    enum Color { RED, GREEN }\n    void f() {\n        Color.|\n    }',
        ),
      ),
    ).toEqual(expect.arrayContaining(['RED', 'GREEN', 'values()']));
    expect(
      labels(
        inClass('    private int size;\n    void f() {\n        this.|\n    }'),
      ),
    ).toEqual(expect.arrayContaining(['size', 'f()']));
  });

  it('inserts calls with the caret between the parentheses', () => {
    const add = at(inMethod('        words.ad|')).items.find(
      ({ label, tail }) => label === 'add' && tail === '(String e)',
    )!;
    expect(add.insert).toBe('add($0)');
    expect(add.snippet).toBe(true);
    expect(add.parameterHints).toBe(true);
    // A void call that is the whole statement gets its semicolon, as in IntelliJ.
    expect(item(inMethod('        words.cle|'), 'clear').insert).toBe(
      'clear();',
    );
  });
});

describe('Java completion: templates', () => {
  it('offers live templates in statements', () => {
    const result = labels(inMethod('        so|'));
    expect(result).toEqual(
      expect.arrayContaining(['sout', 'soutv', 'soutm', 'soutp', 'souf']),
    );
    expect(item(inMethod('        sout|'), 'sout').insert).toBe(
      'System.out.println($0);',
    );
    expect(item(inMethod('        fori|'), 'fori').insert).toContain(
      'for (int ${1:i} = 0;',
    );
    expect(item(inMethod('        soutm|'), 'soutm').insert).toContain(
      'Solution.solve',
    );
    expect(item(inMethod('        soutp|'), 'soutp').insert).toContain(
      '"nums = " + Arrays.toString(nums)',
    );
  });

  it('fills iter, itar and itli with the latest matching variable', () => {
    expect(item(inMethod('        iter|'), 'iter').insert).toBe(
      'for (String ${2:word} : ${1:words}) {\n\t$0\n}',
    );
    expect(item(inMethod('        itar|'), 'itar').insert).toContain(
      '${1:nums}.length',
    );
    expect(item(inMethod('        itli|'), 'itli').insert).toContain(
      '${1:words}.get(i)',
    );
  });

  it('offers postfix templates that replace the expression', () => {
    const forItem = item(inMethod('        words.for|'), 'for');
    expect(forItem.insert).toBe('for (String ${1:word} : words) {\n\t$0\n}');
    expect(forItem.edits?.[0]?.text).toBe('');
    expect(item(inMethod('        nums.fori|'), 'fori').insert).toContain(
      '< nums.length',
    );
    expect(item(inMethod('        text.isEmpty().if|'), 'if').insert).toBe(
      'if (text.isEmpty()) {\n\t$0\n}',
    );
    expect(
      item(inMethod('        text.length().var|'), 'var').insert,
    ).toContain('int ${1:length} = text.length();');
    expect(labels(inMethod('        int x = text.|'))).not.toContain('sout');
  });
});

describe('Java completion: declarations', () => {
  it('proposes names for new variables from their type', () => {
    expect(labels(inMethod('        Map<String, Integer> |'))).toEqual([
      'stringIntegerMap',
      'integerMap',
      'map',
    ]);
    expect(labels(inMethod('        String |'))).toEqual(['s', 'string']);
    expect(labels(inMethod('        for (String |'))).toContain('s');
    // IntelliJ's names: the elements, the element with the collection, the collection.
    expect(suggestNames(parseType('List<Integer>'))).toEqual([
      'integers',
      'integerList',
      'list',
    ]);
    expect(suggestNames(parseType('int[]'))).toEqual(['ints']);
    expect(suggestNames(parseType('int'), new Set(), 'field')).toEqual([
      'anInt',
    ]);
    expect(suggestNames(parseType('int'), new Set(['i']))).toEqual(['i1']);
  });

  it('offers overrides, interface methods, getters and setters in a class body', () => {
    const code = inClass(
      '    private String name;\n    private final int id = 1;\n    |',
      'class Node implements Comparable<Node>',
    );
    const result = labels(code);
    // IntelliJ's order: getters, setters, then overrides (nearest supertype first).
    const generated = result.filter((label) =>
      /^(public|protected) /.test(label),
    );
    expect(generated).toEqual([
      'public int getId() {...}',
      'public String getName() {...}',
      'public void setName(String name) {...}',
      'public int compareTo(Node o) {...}',
      'protected Object clone() {...}',
      'public boolean equals(Object obj) {...}',
      'public boolean equals(Object obj) (generate via wizard)',
      'public int hashCode() {...}',
      'public int hashCode() (generate via wizard)',
      'public String toString() {...}',
      'public String toString() (generate via wizard)',
      'protected void finalize() {...}',
    ]);
    const generatedItem = (source: string, label: string, tail: string) => {
      const found = at(source).items.find(
        (candidate) => candidate.label === label && candidate.tail === tail,
      );
      if (!found) throw new Error(`No ${label}${tail}`);
      return found;
    };
    expect(
      generatedItem(inClass('    toS|'), 'public String toString', '() {...}')
        .insert,
    ).toBe(
      '@Override\npublic String toString() {\n\treturn super.toString();$0\n}',
    );
    expect(
      generatedItem(
        inClass('    private int x;\n    toS|'),
        'public String toString',
        '() (generate via wizard)',
      ).insert,
    ).toBe(
      '@Override\npublic String toString() {\n\treturn "Solution{" +\n\t\t\t"x=" + x +\n\t\t\t\'}\';\n}$0',
    );
    expect(
      generatedItem(
        code.replace('    |', '    compa|'),
        'public int compareTo',
        '(Node o) {...}',
      ).insert,
    ).toContain('return ${0:0};');
  });

  it('offers types after new, with the expected type first', () => {
    const result = labels(inMethod('        Deque<int[]> stack = new |'));
    // IntelliJ: the classes that fit first, how they are created and where they are from.
    expect(result.slice(0, 3)).toEqual([
      'ArrayDeque<> (java.util)',
      'Deque<int[]>{...} (java.util)',
      'LinkedList<> (java.util)',
    ]);
    expect(
      item(inMethod('        List<String> list = new ArrayL|'), 'ArrayList')
        .insert,
    ).toBe('ArrayList<>($0)');
    const comparator = item(
      inMethod('        Comparator<String> c = new Compa|'),
      'Comparator',
    ).insert;
    expect(comparator).toContain('public int compare(String o1, String o2) {');
    expect(item(inMethod('        int[] copy = new i|'), 'int').insert).toBe(
      'int[$0]',
    );
  });

  it('limits type positions to what fits', () => {
    // After throws IntelliJ lists the exceptions first, then the other classes.
    const thrown = labels(inClass('    void f() throws |'));
    expect(thrown.slice(0, 3)).toEqual([
      'Exception',
      'RuntimeException',
      'Runtime',
    ]);
    const interfaces = labels(inClass('', 'class A implements Comp|'));
    expect(interfaces.slice(0, 3)).toEqual([
      'Comparable<T>',
      'Comparator<T>',
      'CompletionService<V>',
    ]);
    expect(interfaces).not.toContain('Comparison');
    expect(
      labels(inClass('    void f() {\n        try {\n        } catch (|')),
    ).toContain('IllegalArgumentException');
    expect(
      labels(
        inClass(
          '    enum Color { RED, GREEN }\n    void f(Color c) {\n        switch (c) {\n            case |\n        }\n    }',
        ),
      ),
    ).toEqual(['GREEN', 'RED', 'null', 'Color', 'Object']);
    expect(labels(inClass('    @Ov|'))).toEqual(['Override']);
  });

  it('imports classes it inserts', () => {
    const deque = item(
      'class A {\n    void f() {\n        Deq|\n    }\n}',
      'Deque',
    );
    expect(deque.edits).toEqual([
      { from: 0, to: 0, text: 'import java.util.Deque;\n\n' },
    ]);
    const sorted = item(
      'import java.util.List;\n\nclass A {\n    void f() {\n        Deq|\n    }\n}',
      'Deque',
    );
    expect(sorted.edits?.[0]?.text).toBe('import java.util.Deque;\n');
    expect(item(inMethod('        Deq|'), 'Deque').edits).toBeUndefined();
    expect(labels('import java.util.function.Bi|')).toContain(
      'BiFunction<T, U, R>',
    );
  });

  it('stays quiet inside strings and comments', () => {
    expect(at(inMethod('        String s = "pri|";')).items).toEqual([]);
    expect(at(inMethod('        // pri|')).items).toEqual([]);
  });
});

describe('Java parameter info and highlighting', () => {
  it('lists the overloads of the call around the cursor', () => {
    const code = inMethod('        Math.max(1, |);');
    const help = signatureAt(code.replace('|', ''), code.indexOf('|'))!;
    expect(help.signatures.map(({ label }) => label)).toContain(
      'max(int a, int b)',
    );
    expect(help.argIndex).toBe(1);
    const typed = inMethod('        text.compareTo(|);');
    expect(
      signatureAt(typed.replace('|', ''), typed.indexOf('|'))!.signatures[0]!
        .label,
    ).toBe('compareTo(String anotherString)');
  });

  it('marks method declarations, fields, constants and enum constants', () => {
    const source =
      'class A {\n    static final int MAX = 1;\n    int count;\n    enum E { ONE }\n    void run() {\n        count = MAX + Integer.MAX_VALUE;\n        E e = E.ONE;\n    }\n}\n';
    const tokens = semanticTokens(source).map(
      ({ start, length, type, modifiers }) =>
        `${source.slice(start, start + length)}:${type}${modifiers.length ? '.' + modifiers.join('.') : ''}`,
    );
    expect(tokens).toEqual(
      expect.arrayContaining([
        'MAX:property.declaration.static.readonly',
        'count:property.declaration',
        'ONE:enumMember.declaration.static.readonly',
        'run:method.declaration',
        'count:property',
        'MAX:property.static.readonly',
        'MAX_VALUE:property.static.readonly',
        'ONE:enumMember.static.readonly',
      ]),
    );
  });
});

describe('Java types worked out from a collector', () => {
  const typeOf = async (expression: string) => {
    const { hoverAt } =
      await import('../src/features/workspace/java/navigation');
    const source = inMethod(
      `        var found = ${expression};\n        System.out.println(found);`,
    ).replace('|', '');
    return hoverAt(source, source.indexOf('println(found') + 9);
  };

  it.each([
    [
      'words.stream().collect(Collectors.groupingBy(String::length))',
      'Map<Integer, List<String>> found',
    ],
    [
      'words.stream().collect(Collectors.groupingBy(w -> w.charAt(0), Collectors.counting()))',
      'Map<Character, Long> found',
    ],
    [
      'words.stream().collect(Collectors.toMap(w -> w, String::length))',
      'Map<String, Integer> found',
    ],
    [
      'words.stream().collect(Collectors.toCollection(TreeSet::new))',
      'TreeSet<String> found',
    ],
    ['words.stream().collect(Collectors.toList())', 'List<String> found'],
  ])('%s', async (expression, expected) => {
    expect(await typeOf(expression)).toBe(expected);
  });

  it('colours "var" as a keyword only where it stands for a type', () => {
    const source =
      'class A {\n    void f() {\n        var var = 1;\n        System.out.println(var);\n    }\n}\n';
    const keywords = semanticTokens(source).filter(
      ({ type }) => type === 'keyword',
    );
    expect(keywords.map(({ start }) => start)).toEqual([
      source.indexOf('var var'),
    ]);
  });
});

describe('Java inline hints, hover and declarations', () => {
  it('shows parameter names before literal arguments, as IntelliJ does', async () => {
    const { parameterHints } =
      await import('../src/features/workspace/java/hints');
    const source = inMethod(
      '        String part = text.substring(1);\n        Arrays.fill(nums, -1);\n        words.add("x");\n        System.out.println(5);\n        int big = Math.max(1, 2);\n        String cut = text.substring(1, 3);\n        throw new IllegalStateException("stop");',
    ).replace('|', '');
    const hints = parameterHints(source).map(
      ({ offset, name }) => `${name}:${source.slice(offset, offset + 2)}`,
    );
    expect(hints).toEqual(['beginIndex:1)', 'val:-1']);
  });

  it('describes the symbol under the cursor and finds its declaration', async () => {
    const { declarationAt, hoverAt } =
      await import('../src/features/workspace/java/navigation');
    const code = inMethod('        int total = count + words.size();');
    const source = code.replace('|', '');
    expect(hoverAt(source, source.indexOf('words.size') + 1)).toBe(
      'List<String> words',
    );
    expect(hoverAt(source, source.indexOf('size()') + 1)).toBe(
      'List\nint size()',
    );
    expect(hoverAt(source, source.indexOf('count +') + 1)).toBe(
      'Solution\nint count',
    );
    const declaration = declarationAt(source, source.indexOf('count +') + 1)!;
    expect(source.slice(declaration.start, declaration.end)).toBe('count');
    expect(declaration.start).toBe(source.indexOf('count;'));
  });

  it('grays out local variables that are never used', () => {
    const source =
      'class A {\n    void f() {\n        int unused = 1;\n        int used = 2;\n        System.out.println(used);\n    }\n}\n';
    const unused = semanticTokens(source)
      .filter(({ modifiers }) => modifiers.includes('unused'))
      .map(({ start, length }) => source.slice(start, start + length));
    expect(unused).toEqual(['unused']);
  });
});

describe('Java missing imports', () => {
  it('marks JDK classes used without an import and offers the import', async () => {
    const { missingImports } =
      await import('../src/features/workspace/java/imports');
    const source =
      'import java.util.List;\n\nclass A<Key> {\n    Key key;\n    void f() {\n        List<Integer> a = new ArrayList<>();\n        Deque<String> d = new ArrayDeque<>();\n        String s = Integer.toString(1);\n        Map.Entry<String, Integer> e = null;\n    }\n}\n';
    const missing = missingImports(source);
    expect(
      missing.map(({ name, qualified }) => `${name}:${qualified}`),
    ).toEqual([
      'ArrayList:java.util.ArrayList',
      'Deque:java.util.Deque',
      'ArrayDeque:java.util.ArrayDeque',
      'Map:java.util.Map',
    ]);
    expect(missing[0]!.edit).toEqual({
      from: 0,
      to: 0,
      text: 'import java.util.ArrayList;\n',
    });
    expect(
      missingImports(
        'import java.util.*;\n\nclass A {\n    List<Integer> a = new ArrayList<>();\n}\n',
      ),
    ).toEqual([]);
  });
});

describe('Java completion ranked like IntelliJ', () => {
  const group = inClass(
    '    private final List<String> students = new ArrayList<>();\n\n' +
      '    public List<String> getStudentsByDiscipline(String discipline) {\n        return students;\n    }\n\n' +
      '    public int size() {\n        return students.size();\n    }\n\n' +
      '    @Override\n    public String toString() {\n        return "";\n    }\n\n' +
      '    void report(String name) {\n        System.out.println(\n            name\n        );\n        i|\n    }',
    'public class Group',
  );

  it('orders "i" as IntelliJ: keywords, names containing it, then templates', () => {
    // A fresh IntelliJ (no usage history): live templates follow the code items when one of
    // those matches from the start.
    expect(labels(group).slice(-11)).toEqual([
      'ifn',
      'inn',
      'inst',
      'itar',
      'itco',
      'iten',
      'iter',
      'itit',
      'itli',
      'itm',
      'ittok',
    ]);
    expect(labels(group).slice(0, 12)).toEqual([
      'if',
      'int',
      'interface',
      'getStudentsByDiscipline(String discipline)',
      'size()',
      'toString()',
      'notify()',
      'notifyAll()',
      'wait()',
      'wait(long timeoutMillis)',
      'wait(long timeoutMillis, int nanos)',
      'finalize()',
    ]);
  });

  it('matches the first letter with its case, like IntelliJ', () => {
    expect(labels(group)).not.toContain('Integer');
    expect(labels(group.replace('i|', 'I|'))).toEqual(
      expect.arrayContaining([
        'Integer',
        'IllegalArgumentException',
        'Iterator<E>',
      ]),
    );
    expect(labels(group.replace('i|', 'I|'))).not.toContain('if');
    expect(labels(group.replace('i|', 'Map|'))).toEqual(
      expect.arrayContaining(['Map<K, V>', 'HashMap<K, V>', 'TreeMap<K, V>']),
    );
    expect(labels(group.replace('i|', 'gSBD|'))[0]).toBe(
      'getStudentsByDiscipline(String discipline)',
    );
  });
});

/** Orders checked against IntelliJ IDEA 2025.3 (basic completion, no usage history). */
describe('Java completion as IntelliJ lists it', () => {
  const fields =
    '    private int count;\n    private final List<String> names = new ArrayList<>();\n    static final int MAX = 10;\n\n';
  const helpers =
    '    private int helper(int value) {\n        return value * 2;\n    }\n\n    static String label(String text) {\n        return text;\n    }\n';
  const scene = (body: string) =>
    inClass(
      `${fields}    public int solve(int[] nums, String text) {\n        List<Integer> list = new ArrayList<>();\n        Map<String, Integer> counts = new HashMap<>();\n${body}\n        return 0;\n    }\n\n${helpers}`,
    );

  it('orders a statement: variables, members, Object, keywords', () => {
    expect(labels(scene('        |')).slice(0, 13)).toEqual([
      'counts',
      'count',
      'list',
      'nums',
      'text',
      'names',
      'helper(int value)',
      'label(String text)',
      'MAX ( = 10)',
      'clone()',
      'equals(Object obj)',
      'hashCode()',
      'toString()',
    ]);
  });

  it('chains a variable when nothing typed fits the expected type', () => {
    expect(labels(scene('        int value = g|')).slice(0, 6)).toEqual([
      'getClass()',
      'counts.get(Object key)',
      'counts.getOrDefault(Object key, Integer defaultValue)',
      'list.get(int index)',
      'list.getFirst()',
      'list.getLast()',
    ]);
  });

  it('lists a collection with its stream operations', () => {
    expect(labels(scene('        list.s|')).slice(0, 8)).toEqual([
      'set(int index, Integer element)',
      'size()',
      'sort(Comparator<? super Integer> c)',
      'spliterator()',
      'subList(int fromIndex, int toIndex)',
      'stream().spliterator()',
      'stream()',
      'stream().sequential()',
    ]);
  });

  it('offers a class body its getters and overrides', () => {
    expect(labels(inClass(`${fields}    g|\n\n${helpers}`))).toEqual([
      'public int getCount() {...}',
      'public int getMAX() {...}',
      'public List<String> getNames() {...}',
      'public String toString() {...}',
      'public String toString() (generate via wizard)',
      'geti',
    ]);
  });

  it('names variables like IntelliJ', () => {
    // A local list already exists here, so the last name is made unique.
    expect(labels(scene('        List<String> |'))).toEqual([
      'strings',
      'stringList',
      'list1',
    ]);
    expect(labels(inClass('    private int |'))).toEqual(['anInt']);
    expect(labels(scene('        String n|'))).toEqual(['nString', 'string']);
  });

  it('puts the exceptions first in a catch', () => {
    expect(
      labels(
        scene('        try {\n            count++;\n        } catch (|'),
      ).slice(0, 5),
    ).toEqual([
      'final',
      'Exception',
      'RuntimeException',
      'Runtime',
      'Throwable',
    ]);
  });

  it('offers the postfix templates IntelliJ offers on a list', () => {
    const postfix = at(scene('        names.|'))
      .items.filter(({ kind }) => kind === 'postfix')
      .map(({ label }) => label);
    expect(postfix).toEqual([
      'arg',
      'cast',
      'castvar',
      'field',
      'for',
      'fori',
      'forr',
      'inst',
      'instanceof',
      'iter',
      'lambda',
      'nn',
      'notnull',
      'null',
      'opt',
      'par',
      'reqnonnull',
      'return',
      'serr',
      'souf',
      'sout',
      'soutv',
      'switch',
      'synchronized',
      'toList',
      'toSet',
      'try',
      'var',
    ]);
  });
});

describe('Java completion: parameter types in declarations', () => {
  // The lists as IntelliJ 2025.3 gives them (its classes from javax.* aside).
  it('offers types where a parameter type starts', () => {
    for (const header of [
      'public static int count(Has|) {}',
      'public static int count(final Has|) {}',
      'Solution(Has|) {}',
    ]) {
      expect(
        labels(`public class Solution {\n    ${header}\n}`).slice(0, 3),
      ).toEqual(['HashMap<K, V>', 'HashSet<E>', 'Hashtable<K, V>']);
    }
    expect(labels('record Point(Has|) {\n}').slice(0, 3)).toEqual([
      'HashMap<K, V>',
      'HashSet<E>',
      'Hashtable<K, V>',
    ]);
  });

  it('lists the primitive types and final first, then the types', () => {
    expect(
      labels('public class Solution {\n    void count(|) {}\n}').slice(0, 12),
    ).toEqual([
      'boolean',
      'byte',
      'char',
      'double',
      'final',
      'float',
      'int',
      'long',
      'short',
      'Solution',
      'Class<T>',
      'Exception',
    ]);
    expect(
      labels(
        'public class Solution {\n    void count(String a, Li|) {}\n}',
      ).slice(0, 6),
    ).toEqual([
      'LinkageError',
      'Linkage',
      'LinkedHashMap<K, V>',
      'LinkedHashSet<E>',
      'LinkedList<E>',
      'List<E>',
    ]);
  });

  it('leaves calls in code alone', () => {
    expect(
      at('class A {\n    void m() {\n        count(Has|);\n    }\n}').context,
    ).not.toBe('type');
  });
});

describe('Java completion: an object made in the place of an argument', () => {
  const made = (body: string) =>
    item(
      `import java.util.*;\nimport java.util.function.*;\n\nclass A {\n    void f(List<Integer> list) {\n        ${body}\n    }\n}\n`,
      body.includes('new Comp') ? 'Comparator' : 'Consumer',
    ).insert;

  it('names a real type, not the wildcard the method takes', () => {
    for (const body of [
      'list.sort(new Comp|);',
      'Collections.sort(list, new Comp|);',
    ]) {
      expect(made(body)).toContain('Comparator<Integer>() {');
      expect(made(body)).toContain('compare(Integer o1, Integer o2)');
    }
    expect(made('list.forEach(new Cons|);')).toContain('Consumer<Integer>() {');
  });
});

describe('Java completion: what every enum of the JDK has', () => {
  it('is offered beside its constants', () => {
    const own = labels(
      inMethod('        java.math.RoundingMode r = null; r.|'),
    );
    expect(own).toEqual(expect.arrayContaining(['name()', 'ordinal()']));
    const shared = labels(
      'import java.time.*;\n\nclass B {\n    void f() {\n        DayOfWeek.|\n    }\n}\n',
    );
    expect(shared).toEqual(
      expect.arrayContaining(['MONDAY', 'values()', 'valueOf(String name)']),
    );
  });
});

describe('Java completion: names whose type is said elsewhere', () => {
  it('knows what a queue holds inside its comparator', () => {
    expect(
      labels(
        'import java.util.*;\n\nclass A {\n    record Node(int id, int cost) {}\n    void f() {\n        PriorityQueue<Node> pq = new PriorityQueue<>(Comparator.comparingInt(n -> n.|));\n    }\n}\n',
      ),
    ).toEqual(expect.arrayContaining(['id()', 'cost()']));
  });

  it.each([
    ['a variable', 'Comparator<String> c = (a, b) -> a.|'],
    ['a result', 'Comparator<String> f() { return (a, b) -> b.|; }'],
    [
      'a branch',
      'void f(boolean up) { Comparator<String> c = up ? (a, b) -> a.| : null; }',
    ],
    [
      'a lambda in a lambda',
      'void f() { Function<Integer, Function<String, Integer>> f = n -> s -> s.|; }',
    ],
    [
      'a branch of a switch',
      'Comparator<String> f(int n) { return switch (n) { case 1 -> (a, b) -> a.|; default -> null; }; }',
    ],
    [
      'a part of a record',
      'record Named(String name) {} void f(Object o) { switch (o) { case Named(var n) -> n.|; } }',
    ],
    [
      'an enum constant with its own body',
      'enum E { A { void g(String q) { q.|; } } }',
    ],
  ])('knows a String given through %s', (_name, body) => {
    expect(
      labels(
        `import java.util.*;\nimport java.util.function.*;\n\npublic class Solution {\n    ${body}\n}\n`,
      ),
    ).toContain('toUpperCase()');
  });
});

describe('Java completion: code that compiles as it is inserted', () => {
  const lambda = (
    body: string,
    label = body.split('.').at(-1)!.replace('|', ''),
  ) => item(inMethod(`        words.forEach(w -> ${body});`), label).insert;

  it('writes no ";" where the call is the whole body of a lambda', () => {
    expect(lambda('System.out.println|')).toBe('println()');
    expect(lambda('System.out.prin|', 'print')).toBe('print($0)');
    expect(lambda('sout|')).toBe('System.out.println($0)');
    expect(lambda('w.sout|')).toBe('System.out.println(w)$0');
    // What is no expression goes in braces.
    expect(lambda('w.nn|')).toBe('{\n\tif (w != null) {\n\t\t$0\n\t}\n}');
    expect(lambda('w.var|')).toBe('{\n\tString ${1:w1} = w;$0\n}');
    // In a rule of a switch the call is a statement.
    expect(
      item(
        inMethod(
          '        switch (count) {\n            case 1 -> words.clea|\n        }',
        ),
        'clear',
      ).insert,
    ).toBe('clear();');
    expect(item(inMethod('        sout|'), 'sout').insert).toBe(
      'System.out.println($0);',
    );
  });

  it('goes on after a cast, but not after an expression in brackets', () => {
    expect(labels(inMethod('        double avg = (double) cou|'))[0]).toBe(
      'count',
    );
    expect(labels(inMethod('        int x = (int) Ma|'))).toContain('Math');
    expect(
      labels(inMethod('        Object o = (List<String>) wor|')),
    ).toContain('words');
    expect(labels(inMethod('        boolean b = (text) i|'))).toEqual([
      'instanceof',
    ]);
    expect(labels(inMethod('        if (count > 0) ret|'))).toContain('return');
  });

  it('offers variables in a call written in a case of an enum', () => {
    const code = (body: string) =>
      `enum Figura { KOLO, KWADRAT }\nclass A {\n    double pole(Figura f, double bok, double wysokosc) {\n        ${body}\n    }\n}\n`;
    expect(
      labels(
        code(
          'return switch (f) { case KOLO -> bok; case KWADRAT -> Math.max(bok, wys|); };',
        ),
      ),
    ).toContain('wysokosc');
    expect(
      labels(code('switch (f) { case KOLO: return Math.max(bok, wys|); }')),
    ).toContain('wysokosc');
    expect(labels(code('switch (f) { case KOLO, KW| }'))).toEqual(['KWADRAT']);
  });

  it('writes Map.Entry whole and gives no keyword for a name', () => {
    const entries = item(
      inMethod('        index.entrySet().for|'),
      'for',
    ).insert;
    expect(entries).toContain('for (Map.Entry<String, List<Integer>> ${1:');
    expect(
      item(
        `import java.util.Map.Entry;\n${inMethod('        index.entrySet().for|')}`,
        'for',
      ).insert,
    ).toContain('for (Entry<String, List<Integer>> ${1:');
    const chars = '        char[] chars = text.toCharArray();\n';
    expect(item(inMethod(chars + '        chars.for|'), 'for').insert).toBe(
      'for (char ${1:aChar} : chars) {\n\t$0\n}',
    );
    expect(item(inMethod(chars + '        iter|'), 'iter').insert).toContain(
      'for (char ${2:aChar} : ',
    );
    // A type written in brings its import.
    expect(
      item(
        'class A {\n    void f(String s) {\n        s.chars().var|\n    }\n}\n',
        'var',
      ).imports,
    ).toEqual(['java.util.stream.IntStream']);
  });

  it('does not annotate twice what stands under @Override', () => {
    const body = (text: string, name: string) =>
      item(inClass(text), name).insert;
    expect(body('    @Override\n    toS|', 'public String toString')).toMatch(
      /^public String toString\(\) \{/,
    );
    expect(
      body('    @Override\n    public toS|', 'public String toString'),
    ).toMatch(/^public String toString\(\) \{/);
    expect(body('    toS|', 'public String toString')).toMatch(/^@Override\n/);
    expect(body('    @Deprecated\n    toS|', 'public String toString')).toMatch(
      /^@Override\n/,
    );
  });

  it('names a class of another package with its import, a nested one with the class around it', () => {
    const others = [
      'package model;\npublic class User { public static class Address { } }\n',
      'package app;\nclass Lista { static class Wezel { } }\n',
    ];
    const main = (line: string, imports = '') =>
      `package app;\n${imports}\npublic class Main {\n    static class Own { }\n    void f() {\n        ${line}\n    }\n}\n`;
    const pick = (label: string, code: string) => {
      const offset = code.indexOf('|');
      const found = complete(
        code.replace('|', ''),
        offset,
        others.map(analysis),
      ).items.find((candidate) => candidate.label === label)!;
      return [found.insert, found.imports];
    };
    expect(pick('User', main('Us|'))).toEqual(['User', ['model.User']]);
    expect(
      pick('User', main('User u = new Us|', 'import model.User;\n')),
    ).toEqual(['User()$0', undefined]);
    expect(pick('Address', main('Addr|'))).toEqual([
      'User.Address',
      ['model.User'],
    ]);
    expect(pick('Wezel', main('Wez|'))).toEqual(['Lista.Wezel', undefined]);
    expect(pick('Own', main('Ow|'))).toEqual(['Own', undefined]);
    expect(pick('User', 'package app;\nimport model.|\nclass A { }\n')[0]).toBe(
      'User',
    );
  });

  it('writes every method an anonymous class must have, the caret in the first', () => {
    const shape =
      'interface Shape { double area(); double perimeter(); String toString(); }\n';
    const made = item(
      shape + inMethod('        Shape s = new Sh|;'),
      'Shape',
    ).insert;
    expect(made).toContain('public double area() {\n\t\treturn ${0:0.0};');
    expect(made).toContain('public double perimeter() {\n\t\treturn 0.0;');
    expect(made).not.toContain('toString');
    const iterator = item(
      inMethod('        Iterator<Integer> it = new Iter|;'),
      'Iterator',
    ).insert;
    expect(iterator).toContain('hasNext()');
    expect(iterator).toContain('public Integer next()');
    expect(
      item(inMethod('        words.sort(new Comp|);'), 'Comparator').insert,
    ).not.toContain('equals');
  });
});
