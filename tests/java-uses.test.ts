import { describe, expect, it } from 'vitest';
import {
  declarationAt,
  usesAt,
} from '../src/features/workspace/java/navigation';

const code = `import java.util.*;

class Solution {
    enum Side { LEFT, RIGHT }
    private int count = 0;

    int sum(int[] nums) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            total += nums[i];
        }
        for (int i = 9; i > 0; i--) count += i;
        return total + this.count; // total
    }

    int sum(int a, int b) {
        int total = a + b;
        return total + sum(new int[]{total}) + (new Solution().count);
    }

    int side(Side side) {
        return switch (side) {
            case LEFT -> 1;
            case RIGHT -> Side.LEFT.ordinal();
        };
    }
}
`;

/** The lines (from 1) of the uses of what stands at the first `word`. */
function uses(word: string) {
  return usesAt(code, code.indexOf(word))?.map(
    ({ start, write }) =>
      `${code.slice(0, start).split('\n').length}${write ? ' write' : ''}`,
  );
}

describe('the uses marked around the caret', () => {
  it('are of the same variable, not of the same word', () => {
    expect(uses('total')).toEqual(['8 write', '10 write', '13']);
    expect(usesAt(code, code.indexOf('i = 9'))?.length).toBe(4);
  });

  it('tell a field, a method with these parameters and a class apart', () => {
    expect(uses('count')).toEqual(['5 write', '12 write', '13', '18']);
    expect(uses('sum')).toEqual(['7', '18']);
    expect(uses('Solution')).toEqual(['3', '18']);
    expect(uses('LEFT')).toEqual(['4', '23', '24']);
  });

  it('are the same from every one of them', () => {
    const all = usesAt(code, code.indexOf('count'))!;
    all.forEach(({ start, end }) => {
      expect(usesAt(code, start)).toEqual(all);
      expect(usesAt(code, end)).toEqual(all);
    });
  });

  it('are none on a keyword, a number, or in a comment', () => {
    expect(uses('import')).toEqual([]);
    expect(uses('return')).toEqual([]);
    expect(usesAt(code, code.indexOf('// total') + 4)).toEqual([]);
  });

  it('follow a class of the library from its type to its constructor', () => {
    const scan =
      'import java.util.*; class A { Scanner in = new Scanner(System.in); }';
    const all = usesAt(scan, scan.indexOf('Scanner'));
    expect(all).toHaveLength(2);
    expect(usesAt(scan, scan.lastIndexOf('Scanner'))).toEqual(all);
    const lists =
      'import java.util.*; class A { void f(List<String> a, List<Integer> b) { a.add("x"); b.add(1); b.add(0, 2); } }';
    expect(usesAt(lists, lists.indexOf('add'))).toHaveLength(2);
  });

  it('tell apart two methods with one name and as many parameters', () => {
    const two =
      'class A { void show(int x) {} void show(String s) {} void f() { show("a"); show(1); show("b"); } }';
    const second = two.indexOf('show(String');
    expect(usesAt(two, second)).toHaveLength(3);
    expect(usesAt(two, two.indexOf('show("a"'))?.[0]?.start).toBe(second);
    expect(declarationAt(two, two.indexOf('show("b"'))?.start).toBe(second);
    expect(usesAt(two, two.indexOf('show'))).toHaveLength(2);
  });

  it('are left to the word for a name not known', () => {
    expect(
      usesAt('class A { int x = missing; }', 'class A { int x = mi'.length),
    ).toBeUndefined();
  });
});
