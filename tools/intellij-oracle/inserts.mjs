// Second oracle batch: what choosing an item inserts (text and caret).
import fs from 'node:fs';

const cases = [];
const add = (id, item, code) => cases.push({ id, mode: `insert:${item}`, code });

const body = (b, extra = '') => `import java.util.*;\n\npublic class Solution {\n    private int count;\n    private String name;\n${extra}\n    public int solve(int[] nums, String text, List<String> words, Map<String, Integer> counts) {\n        Iterator<String> it = words.iterator();\n${b}\n        return 0;\n    }\n}\n`;

const statementTemplates = ['fori', 'itar', 'itco', 'iten', 'itit', 'itli', 'itm', 'ittok', 'ritar', 'iter', 'inst', 'mn', 'mx', 'lazy', 'inn', 'ifn', 'St', 'thr', 'serr', 'sout', 'souf', 'soutm', 'soutp', 'soutv'];
for (const t of statementTemplates) add(`tpl-${t}`, t, body(`        ${t}|`));
add('tpl-lst', 'lst', body('        int last = lst|'));
add('tpl-toar', 'toar', body('        Object[] arr = toar|'));
for (const t of ['psvm', 'main', 'psf', 'psfi', 'psfs', 'prsf', 'geti', 'St']) {
  add(`tpl-class-${t}`, t, `public class Solution {\n    ${t}|\n}\n`);
}
add('tpl-else-if', 'else-if', body('        if (count > 0) {\n            count++;\n        } else-if|'));
add('tpl-soutc', 'soutc', body('        words.forEach(soutc|'));

const postfix = {
  list: 'words', array: 'nums', string: 'text', bool: 'text.isEmpty()', int: 'count', map: 'counts', iterator: 'it',
};
const postfixKeys = ['for', 'fori', 'forr', 'iter', 'var', 'if', 'else', 'not', 'null', 'nn', 'notnull', 'sout', 'serr', 'souf', 'return', 'par', 'cast', 'while', 'stream', 'opt', 'switch', 'try', 'throw', 'arg', 'lambda', 'format', 'reqnonnull', 'assert', 'field', 'new', 'inst', 'instanceof', 'synchronized', 'twr', 'castvar', 'sync', 'val', 'def'];
for (const [name, expr] of Object.entries(postfix)) {
  for (const key of postfixKeys) add(`postfix-${name}-${key}`, key, body(`        ${expr}.${key}|`));
}
add('postfix-type-new', 'new', body('        ArrayList.new|'));
add('postfix-exception-throw', 'throw', body('        new IllegalStateException().throw|'));

const keywords = ['if', 'for', 'while', 'switch', 'try', 'return', 'throw', 'new', 'final', 'int', 'var', 'do', 'synchronized', 'assert', 'class', 'this', 'null', 'boolean', 'record', 'interface', 'enum'];
for (const k of keywords) add(`kw-${k}`, k, body(`        ${k.slice(0, -1) || k}|`));
add('kw-return-void', 'return', 'public class Solution {\n    void f() {\n        retur|\n    }\n}\n');
add('kw-break', 'break', body('        for (int i = 0; i < 3; i++) {\n            brea|\n        }'));
add('kw-continue', 'continue', body('        for (int i = 0; i < 3; i++) {\n            contin|\n        }'));
add('kw-else', 'else', body('        if (count > 0) {\n            count++;\n        } els|'));
add('kw-catch', 'catch', body('        try {\n            count++;\n        } catc|'));
add('kw-finally', 'finally', body('        try {\n            count++;\n        } finall|'));
add('kw-case', 'case', body('        switch (count) {\n            cas|\n        }'));
add('kw-default', 'default', body('        switch (count) {\n            defaul|\n        }'));
add('kw-instanceof', 'instanceof', body('        if (text instanceo|'));
for (const k of ['public', 'private', 'protected', 'static', 'final', 'abstract', 'void', 'int', 'class', 'interface', 'enum', 'record', 'synchronized']) {
  add(`kw-class-${k}`, k, `public class Solution {\n    ${k.slice(0, -1)}|\n}\n`);
}
add('kw-top-class', 'class', `cla|`);
add('kw-top-import', 'import', `impor|\n\npublic class Solution {}\n`);
add('kw-extends', 'extends', `public class Solution exten| {}\n`);
add('kw-implements', 'implements', `public class Solution implem| {}\n`);
add('kw-throws', 'throws', `public class Solution {\n    void f() thro| {}\n}\n`);

// Methods, fields, classes.
add('method-noargs', 'size', body('        words.siz|'));
add('method-args', 'add', body('        words.ad|'));
add('method-args-tail', 'add(String e)', body('        words.ad|'));
add('method-static', 'max', body('        Math.ma|'));
add('method-void-statement', 'clear', body('        words.clea|'));
add('method-chain', 'stream', body('        words.strea|'));
add('method-own', 'solve', body('        solv|'));
add('field-length', 'length', body('        int n = nums.lengt|'));
add('field-static', 'MAX_VALUE', body('        int n = Integer.MAX_|'));
add('local', 'words', body('        word|'));
add('class-import', 'Deque', `public class Solution {\n    void f() {\n        Deq|\n    }\n}\n`);
add('class-import-sorted', 'Deque', `import java.util.List;\nimport java.util.Map;\n\npublic class Solution {\n    void f() {\n        Deq|\n    }\n}\n`);
add('class-import-package', 'Deque', `package app;\n\npublic class Solution {\n    void f() {\n        Deq|\n    }\n}\n`);
add('class-generic-decl', 'ArrayList', body('        ArrayLis|'));
add('new-arraylist', 'ArrayList', body('        List<String> l = new ArrayLis|'));
add('new-arraylist-noexpected', 'ArrayList', body('        var l = new ArrayLis|'));
add('new-hashmap', 'HashMap', body('        Map<String, Integer> m = new HashMa|'));
add('new-stringbuilder', 'StringBuilder', body('        StringBuilder sb = new StringBuild|'));
add('new-int-array', 'int', body('        int[] a = new in|'));
add('new-comparator', 'Comparator', body('        Comparator<String> c = new Comparat|'));
add('new-runnable', 'Runnable', body('        Runnable r = new Runnab|'));
add('new-pq', 'PriorityQueue', body('        PriorityQueue<int[]> pq = new PriorityQue|'));
add('new-exception', 'IllegalArgumentException', body('        throw new IllegalArgumentExcep|'));
add('annotation-override', 'Override', `public class Solution {\n    @Overr|\n    public String toString() { return ""; }\n}\n`);
add('override-toString', 'toString', `public class Solution {\n    toStr|\n}\n`);
add('override-equals', 'equals', `public class Solution {\n    equal|\n}\n`);
add('override-hashCode', 'hashCode', `public class Solution {\n    hashCod|\n}\n`);
add('override-public-toString', 'toString', `public class Solution {\n    public toStr|\n}\n`);
add('implement-compareTo', 'compareTo', `public class Node implements Comparable<Node> {\n    int value;\n\n    compar|\n}\n`);
add('implement-iterator', 'iterator', `import java.util.*;\n\npublic class Bag implements Iterable<String> {\n    iterat|\n}\n`);
add('getter', 'getName', `public class Solution {\n    private String name;\n    private boolean done;\n\n    getNam|\n}\n`);
add('getter-boolean', 'isDone', `public class Solution {\n    private String name;\n    private boolean done;\n\n    isDon|\n}\n`);
add('setter', 'setName', `public class Solution {\n    private String name;\n\n    setNam|\n}\n`);
add('name-string', 's', body('        String |'));
add('name-list', 'strings', body('        List<String> |'));
add('case-enum', 'RED', `public class Solution {\n    enum Color { RED, GREEN }\n\n    void f(Color c) {\n        switch (c) {\n            case R|\n        }\n    }\n}\n`);
add('lambda-param', 'length', body('        words.forEach(w -> w.lengt|'));
add('method-ref', 'length', body('        words.stream().map(String::lengt|'));
add('import-class', 'ArrayList', `import java.util.ArrayLi|\n\npublic class Solution {}\n`);

const txt = cases.map(({ id, mode, code }) => `=== ${id} | ${mode}\n${code.replace('|', '<caret>')}`).join('');
fs.writeFileSync(new URL('./inserts.txt', import.meta.url), txt);
fs.writeFileSync(new URL('./inserts.json', import.meta.url), JSON.stringify(cases));
console.log(cases.length, 'insert cases');
