import {
  newJavaClass,
  type NewJavaClassResult,
} from '../workspace/javaClassTemplate';

/**
 * Classes that tasks of a known kind hand to the participant and to the tests alike: a list's node, a
 * tree's, a graph's. They stand in a read-only file, so both sides know them and nobody changes them.
 * „of” makes a whole structure from numbers, the way LeetCode writes it.
 */
const known: Record<string, string> = {
  ListNode: `/** Element listy. ListNode.of(1, 2, 3) robi listę 1, 2, 3. */
public class ListNode {
    public int val;
    public ListNode next;

    public ListNode() {
    }

    public ListNode(int val) {
        this.val = val;
    }

    public ListNode(int val, ListNode next) {
        this.val = val;
        this.next = next;
    }

    public static ListNode of(int... values) {
        ListNode first = null;
        for (int i = values.length - 1; i >= 0; i--) {
            first = new ListNode(values[i], first);
        }
        return first;
    }
}
`,
  TreeNode: `import java.util.ArrayDeque;
import java.util.Deque;

/** Węzeł drzewa. TreeNode.of(1, null, 2, 3) robi drzewo podane poziomami, null to brak dziecka. */
public class TreeNode {
    public int val;
    public TreeNode left;
    public TreeNode right;

    public TreeNode() {
    }

    public TreeNode(int val) {
        this.val = val;
    }

    public TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }

    public static TreeNode of(Integer... levels) {
        if (levels.length == 0 || levels[0] == null) {
            return null;
        }
        TreeNode root = new TreeNode(levels[0]);
        Deque<TreeNode> parents = new ArrayDeque<>();
        parents.add(root);
        for (int i = 1; i < levels.length; i += 2) {
            TreeNode parent = parents.remove();
            if (levels[i] != null) {
                parent.left = new TreeNode(levels[i]);
                parents.add(parent.left);
            }
            if (i + 1 < levels.length && levels[i + 1] != null) {
                parent.right = new TreeNode(levels[i + 1]);
                parents.add(parent.right);
            }
        }
        return root;
    }
}
`,
  Node: `import java.util.ArrayList;
import java.util.List;

/** Wierzchołek grafu. Node.of(new int[][] {{2}, {1}}) robi graf: sąsiedzi wierzchołka 1, potem 2 i tak dalej. */
public class Node {
    public int val;
    public List<Node> neighbors = new ArrayList<>();

    public Node() {
    }

    public Node(int val) {
        this.val = val;
    }

    public static Node of(int[][] neighbors) {
        List<Node> nodes = new ArrayList<>();
        for (int i = 0; i < neighbors.length; i++) {
            nodes.add(new Node(i + 1));
        }
        for (int i = 0; i < neighbors.length; i++) {
            for (int number : neighbors[i]) {
                nodes.get(i).neighbors.add(nodes.get(number - 1));
            }
        }
        return nodes.isEmpty() ? null : nodes.get(0);
    }
}
`,
};

/** An example value of such a class, as one writes it in a test. */
export const sharedExample: Record<string, string> = {
  ListNode: 'ListNode.of(1, 2, 3)',
  TreeNode: 'TreeNode.of(1, 2, 3)',
  Node: 'Node.of(new int[][] {{2}, {1}})',
};

/** The file of a class the method uses and the task does not have yet: a known one whole, another empty. */
export function sharedClass(name: string): NewJavaClassResult | undefined {
  const created = newJavaClass('src', name, 'class');
  if ('error' in created) return undefined;
  const content = known[name] ?? `public class ${name} {\n    \n}\n`;
  return {
    ...created,
    content,
    caret: known[name]
      ? { lineNumber: 1, column: 1 }
      : { lineNumber: 2, column: 5 },
  } as NewJavaClassResult;
}
