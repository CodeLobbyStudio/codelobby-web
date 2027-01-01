/*
 * Copyright (c) 2026 Jędrzej Stefanowski. All rights reserved.
 * Part of the Java engine of the CodeLobby editor. See LICENSE in the repository root.
 */
/**
 * Small pieces of what is written in tasks, read by the engine once ahead: the classes they use (texts, numbers,
 * collections) are taken out of the JDK's model then, not in the middle of an editor's opening. Shown to nobody.
 */
export const warmSources: readonly string[] = [
  `public class Solution {
    private int calls;

    public static int count(String text, int limit) {
        int found = 0;
        for (char c : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(c) >= 0 && Character.isLetter(c)) {
                found++;
            }
        }
        StringBuilder out = new StringBuilder();
        out.append(found).append(text.charAt(0)).append(text.substring(1).trim());
        System.out.println(out.reverse().toString() + Integer.parseInt("1"));
        return Math.max(found, limit);
    }
}
`,
  `import java.util.*;

public class Solution {
    record Edge(int to, double cost) {}

    public List<Integer> solve(int[] values, List<String> words) {
        Map<String, Integer> seen = new HashMap<>();
        for (String word : words) {
            seen.put(word, seen.getOrDefault(word, 0) + 1);
        }
        Set<Integer> unique = new TreeSet<>();
        Deque<Integer> queue = new ArrayDeque<>();
        PriorityQueue<Edge> edges = new PriorityQueue<>((a, b) -> Double.compare(a.cost(), b.cost()));
        for (int value : values) {
            unique.add(value);
            queue.addLast(value);
            edges.add(new Edge(value, 1.5));
        }
        List<Integer> result = new ArrayList<>(unique);
        Collections.sort(result);
        Arrays.sort(values);
        while (!queue.isEmpty()) {
            result.add(queue.pollFirst());
        }
        return result;
    }
}
`,
];
