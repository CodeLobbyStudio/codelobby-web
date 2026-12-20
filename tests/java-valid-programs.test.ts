import { describe, expect, it } from 'vitest';
import { diagnose } from '../src/features/workspace/java/diagnostics';

/**
 * Valid Java that IntelliJ IDEA highlights without a single error. The editor must not
 * underline anything in it either: every check added to diagnostics runs against these.
 */
const programs: Record<string, string> = {
  collectors: `import java.util.*;
import java.util.stream.*;

public class Solution {
    record Run(String player, String task, int ms) {}

    public List<Run> podium(List<Run> runs) {
        Comparator<Run> byTime = Comparator.comparingInt(Run::ms);
        var byPlayer = runs.stream().collect(Collectors.groupingBy(Run::player));
        List<Run> ofOla = byPlayer.get("Ola");
        Map<String, Integer> times = runs.stream().collect(Collectors.toMap(Run::player, Run::ms, Math::min));
        int quickest = times.get("Ola");
        Map<String, Set<String>> tasks = runs.stream()
                .collect(Collectors.groupingBy(Run::player, Collectors.mapping(Run::task, Collectors.toSet())));
        Set<String> done = tasks.get("Ola");
        Map<String, Long> tries = runs.stream().collect(Collectors.groupingBy(run -> run.task(), Collectors.counting()));
        long count = tries.get("sum") + quickest + ofOla.size() + done.size();
        TreeMap<String, List<Run>> sorted = runs.stream()
                .collect(Collectors.groupingBy(Run::task, TreeMap::new, Collectors.toList()));
        Run first = sorted.firstEntry().getValue().get((int) count);
        Map<Boolean, List<Run>> quick = runs.stream().collect(Collectors.partitioningBy(run -> run.ms() < first.ms()));
        List<Run> slow = quick.get(false);
        String names = runs.stream().map(Run::player).collect(Collectors.joining(", "));
        var best = byPlayer.values().stream()
                .map(all -> Collections.min(all, byTime))
                .sorted(byTime)
                .toList();
        return best.subList(0, Math.min(slow.size(), names.length()));
    }
}
`,
  streams: `import java.util.*;
import java.util.stream.*;

public class Solution {
    public List<String> words(List<Integer> nums, Map<String, Integer> counts) {
        List<String> names = nums.stream().map(x -> x.toString()).collect(Collectors.toList());
        List<String> sorted = names.stream().sorted().toList();
        Map<Integer, List<String>> byLength = names.stream().collect(Collectors.groupingBy(String::length));
        int sum = nums.stream().mapToInt(Integer::intValue).sum();
        Optional<Integer> first = nums.stream().findFirst();
        int value = first.orElse(0);
        Set<String> keys = new HashSet<>(counts.keySet());
        List<Map.Entry<String, Integer>> entries = new ArrayList<>(counts.entrySet());
        entries.sort(Map.Entry.comparingByValue());
        String joined = String.join(",", names);
        long count = names.stream().filter(s -> !s.isEmpty()).count();
        double avg = nums.stream().mapToDouble(Integer::doubleValue).average().orElse(0);
        int[] arr = nums.stream().mapToInt(i -> i).toArray();
        Integer[] boxed = nums.toArray(new Integer[0]);
        List<Integer> copy = Arrays.asList(1, 2, 3);
        List<List<Integer>> grid = new ArrayList<>();
        grid.add(new ArrayList<>());
        grid.get(0).add(sum + value + (int) count + (int) avg + arr.length + boxed.length + copy.size());
        Collections.sort(names);
        names.forEach(System.out::println);
        Deque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[]{1, 2});
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] - b[0]);
        pq.offer(stack.pop());
        Map<Character, Integer> freq = new TreeMap<>();
        for (char c : joined.toCharArray()) {
            freq.merge(c, 1, Integer::sum);
        }
        StringBuilder sb = new StringBuilder();
        sb.append(joined).append(',').append(keys.size());
        return sorted;
    }
}
`,
  algorithms: `import java.util.*;

public class Solution {
    private static final int MOD = 1_000_000_007;
    private final Map<Long, Long> memo = new HashMap<>();

    public int solve(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) {
                return mid;
            } else if (nums[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        long result = 1;
        for (int i = 0; i < nums.length; i++) {
            result = (result * nums[i]) % MOD;
        }
        char c = 'a';
        c += 1;
        byte b = 10;
        short sh = -5;
        int fromChar = 'z' - c;
        double ratio = nums.length > 0 ? (double) left / nums.length : 0.0;
        boolean[] seen = new boolean[nums.length];
        int[][] dp = new int[nums.length + 1][target + 1];
        String text = "x" + result + ratio + b + sh + fromChar + seen.length + dp.length;
        Integer boxed = 5;
        int unboxed = boxed;
        long widened = unboxed;
        Object any = text;
        if (any instanceof String s && !s.isEmpty()) {
            return s.length();
        }
        switch (text.length()) {
            case 1 -> {
                return 1;
            }
            default -> {
                return (int) widened;
            }
        }
    }

    long fib(long n) {
        if (n < 2) return n;
        if (memo.containsKey(n)) return memo.get(n);
        long value = fib(n - 1) + fib(n - 2);
        memo.put(n, value);
        return value;
    }

    record Point(int x, int y) {
        Point {
            if (x < 0) throw new IllegalArgumentException("x");
        }

        int dist() {
            return Math.abs(x) + Math.abs(y);
        }
    }

    enum Dir { UP, DOWN }

    int move(Dir d) {
        return switch (d) {
            case UP -> 1;
            case DOWN -> -1;
        };
    }

    static <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T item : items) {
            if (item.compareTo(best) > 0) best = item;
        }
        return best;
    }

    interface Shape {
        double area();

        default String name() {
            return "shape";
        }
    }

    static class Circle implements Shape {
        private final double r;

        Circle(double r) {
            this.r = r;
        }

        @Override
        public double area() {
            return Math.PI * r * r;
        }
    }

    void io() throws InterruptedException {
        Thread.sleep(1);
        try {
            Thread.sleep(1);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            System.out.println("done");
        }
        Runnable r = () -> System.out.println("x");
        r.run();
        Comparator<String> byLen = Comparator.comparing(String::length);
        List<String> list = new ArrayList<>(List.of("a", "bb"));
        list.sort(byLen.thenComparing(Comparator.reverseOrder()));
        int x;
        if (list.isEmpty()) {
            x = 1;
        } else {
            x = 2;
        }
        System.out.println(x);
        final int y;
        y = 3;
        System.out.println(y);
    }
}
`,
  overridesFlowAndSwitches: `import java.util.*;

public class Solution implements Comparable<Solution> {
    private final int size;
    private int count;

    public Solution(int size) {
        this.size = size;
    }

    public Solution() {
        this(0);
    }

    @Override
    public int compareTo(Solution other) {
        return Integer.compare(size, other.size);
    }

    @Override
    public String toString() {
        return "Solution" + size;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Solution s && s.size == size;
    }

    @Override
    public int hashCode() {
        return Objects.hash(size);
    }

    int sum(int a) {
        return a;
    }

    int sum(int a, int b) {
        return a + b;
    }

    double sum(double a, double b) {
        return a + b;
    }

    int loop(int[] nums) {
        int i = 0;
        while (true) {
            if (i >= nums.length) break;
            i++;
        }
        for (;;) {
            if (i-- == 0) {
                break;
            }
        }
        outer:
        while (true) {
            for (int j = 0; j < 3; j++) {
                if (j == 2) break outer;
            }
        }
        while (true) {
            switch (i) {
                case 1 -> count++;
                default -> count--;
            }
            if (count > 5) return count;
        }
    }

    int labels(String s, int n) {
        switch (s) {
            case "a":
                return 1;
            case "b":
                return 2;
        }
        switch (n) {
            case 1, 2 -> count++;
            case 3 -> count--;
            default -> {}
        }
        var list = new ArrayList<String>();
        var total = 0;
        for (var item : list) total += item.length();
        int x;
        if (n > 0) {
            x = 1;
        } else if (n < 0) {
            x = -1;
        } else {
            x = 0;
        }
        int y;
        y = x;
        int z;
        try {
            z = Integer.parseInt(s);
        } catch (NumberFormatException e) {
            z = 0;
        }
        boolean done = !list.isEmpty();
        Runnable r = () -> {
            return;
        };
        return x + y + z + total + (done ? 1 : 0);
    }

    static Solution create() {
        return new Solution(3);
    }

    enum Kind { A, B }

    static int kind(Kind k) {
        return switch (k) {
            case A -> 1;
            case B -> 2;
        };
    }

    interface Shape {
        double area();
    }

    record Square(double side) implements Shape {
        @Override
        public double area() {
            return side * side;
        }
    }

    abstract static class Base {
        abstract void run();
    }

    static class Impl extends Base {
        @Override
        void run() {
            Runnable task = new Runnable() {
                @Override
                public void run() {
                    System.out.println(this);
                }
            };
            task.run();
        }
    }
}
`,
  patterns: `import java.util.*;

public class Solution {
    sealed interface Shape permits Circle, Square, Frame {}
    record Point(int x, int y) {}
    record Circle(Point center, double r) implements Shape {}
    record Square(double side) implements Shape {}
    record Frame(Point from, Point to) implements Shape {}

    double area(Shape shape) {
        return switch (shape) {
            case Circle(Point center, double r) when center.x() > 0 && r > 0 -> Math.PI * r * r;
            case Circle(var center, var r) -> r * center.y();
            case Square(double side) -> side * side;
            case Frame(Point(var x1, int y1), Point(int x2, int y2)) -> {
                int width = Math.abs(x1 - x2);
                yield width * Math.abs(y1 - y2);
            }
        };
    }

    String kind(Object value) {
        return switch (value) {
            case null -> "nothing";
            case Integer i when i > 0 && i < 10 -> "digit " + i.intValue();
            case Integer i when i > 0 -> "number " + i;
            case Integer i -> "negative " + -i;
            case Character c -> "letter " + Character.toUpperCase(c);
            case int[] numbers when numbers.length > 1 -> "numbers " + numbers[1];
            case Collection<?> c -> "of " + c.size();
            default -> value.toString();
        };
    }

    int old(Object value) {
        switch (value) {
            case String s when s.isEmpty():
                return 0;
            case String s:
                String trimmed = s.trim();
                return trimmed.length();
            default:
                break;
        }
        return -1;
    }

    boolean same(Object other, Object third) {
        String said = "";
        if (other instanceof Integer i) said += i;
        if (third instanceof Integer i) said += i.hashCode();
        if (!(other instanceof Frame(Point(var x, var y), var to))) return said.isEmpty();
        return x == y && to.x() > 0;
    }
}
`,
  ownBodies: `import java.util.*;
import java.util.function.*;

public class Solution {
    @interface Task {
        String value() default "";

        int[] ids() default {};
    }

    enum Op implements IntBinaryOperator {
        PLUS("+", 1) {
            @Override
            public int applyAsInt(int a, int b) {
                return a + b;
            }
        },
        TIMES("*", 2) {
            private int calls;

            @Override
            public int applyAsInt(int a, int b) {
                calls++;
                return a * b + calls - calls;
            }
        };

        final String sign;
        final int order;

        Op(String sign, int order) {
            this.sign = sign;
            this.order = order;
        }
    }

    enum Rule {
        LONGER((a, b) -> a.length() - b.length()),
        LATER((a, b) -> {
            int by = b.compareTo(a);
            return by;
        });

        final Comparator<String> order;

        Rule(Comparator<String> order) {
            this.order = order;
        }
    }

    private final Map<String, Integer> points = new HashMap<>() {{
        put("Ola", 3);
        put("Jan", size());
    }};

    @Task(value = "numbers", ids = {1, 2})
    @SuppressWarnings({"unchecked", "rawtypes"})
    Iterator<Integer> upTo(int last) {
        return new Iterator<>() {
            private int next = 1;

            @Override
            public boolean hasNext() {
                return next <= last;
            }

            @Override
            public Integer next() {
                if (!hasNext()) throw new NoSuchElementException();
                return step();
            }

            private int step() {
                return next++;
            }
        };
    }

    int total() {
        var counter = new Object() {
            int sum = 0;

            void add(int value) {
                sum += value;
            }
        };
        points.values().forEach(counter::add);
        return counter.sum + Op.PLUS.applyAsInt(1, 2) + Rule.LONGER.order.compare("a", "bc");
    }

    Comparator<String> byLength(String a) {
        return new Comparator<>() {
            @Override
            public int compare(String a, String b) {
                return a.length() - b.length();
            }
        };
    }
}
`,
  fromTarget: `import java.util.*;
import java.util.function.*;

public class Solution {
    interface Shape {}
    record Circle(double r) implements Shape {}
    record Square(double side) implements Shape {}

    List<Integer> none(boolean empty) {
        if (empty) return Collections.emptyList();
        return List.of();
    }

    Optional<String> longer(String text) {
        if (text == null) return Optional.empty();
        return Optional.of(text).filter(t -> t.length() > 3);
    }

    List<Shape> shapes(Map<Integer, List<Integer>> graph, List<List<Integer>> levels) {
        for (int next : graph.getOrDefault(1, List.of())) levels.add(Arrays.asList(next, 2));
        levels.add(List.of());
        levels.get(0).sort(Comparator.reverseOrder());
        Map<String, Integer> points = Map.of();
        List<Shape> shapes = new ArrayList<>(List.of(new Circle(1), new Square(2)));
        List<Shape> more = Arrays.asList(new Square(points.size()), new Circle(2));
        shapes.addAll(more);
        return shapes;
    }

    void sort(Map<String, Integer> counts, List<Integer> numbers, List<String> words) {
        Comparator<Integer> down = (a, b) -> a < b ? 1 : -1;
        Function<Integer, String> parity = n -> n % 2 == 0 ? "even" : "odd";
        numbers.sort(down);
        numbers.stream().map(n -> n + "!").forEach(s -> System.out.println(s.length()));
        words.stream().map(w -> w.length() > 3 ? w.substring(0, 3) : w)
                .forEach(s -> System.out.println(s.toUpperCase() + parity.apply(1)));
        words.stream().map(w -> {
            if (w.isEmpty()) return null;
            String trimmed = w.trim();
            return trimmed;
        }).filter(t -> t != null && t.length() > 1).forEach(System.out::println);
        counts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(3)
                .forEach(e -> System.out.println(e.getKey()));
        List<Map.Entry<String, Integer>> entries = new ArrayList<>(counts.entrySet());
        entries.sort(Comparator.comparing(Map.Entry<String, Integer>::getValue));
    }
}
`,
  flow: `import java.io.*;
import java.nio.file.*;

public class Solution {
    static final int STEP = 4;

    int count(int[] numbers) {
        int even = 0, odd = 0;
        for (int n : numbers)
            if (n % 2 == 0) even += n;
            else odd += n;
        for (int i = 0; i < 3; i++)
            if (i > 1) {
                odd++;
            } else odd += i;
        return even - odd;
    }

    int sum(String[] words) {
        int sum = 0;
        for (String w : words) {
            int value;
            if (w.equals("one")) {
                value = 1;
            } else {
                continue;
            }
            sum += value;
        }
        return sum;
    }

    int rounds(int[] a) {
        int count = 0;
        while (true) {
            boolean changed = false;
            for (int i = 1; i < a.length; i++) {
                if (a[i] < a[i - 1]) {
                    changed = true;
                    break;
                }
            }
            if (!changed) return count;
            count++;
        }
    }

    int first(String s) {
        final int n = s.length();
        return n;
    }

    int second(int numbers[], int more) {
        int n = numbers.length + more;
        n = n + 1;
        return n;
    }

    String read(Path path) {
        try (BufferedReader in = Files.newBufferedReader(path)) {
            String line;
            while ((line = in.readLine()) != null) System.out.println(line);
            return "end " + line;
        } catch (final IOException e) {
            return e.getMessage();
        }
    }

    int constants() {
        final int low = 5;
        byte b = low;
        short s = 'a';
        char c = STEP + 'a';
        double half = 0x1.8p-1;
        String text = """
                three \\""" quotes
                """;
        return b + s + c + (int) half + text.length();
    }

    public static void main(String args[]) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        System.out.println(in.readLine() + args.length);
    }
}
`,
  guards: `import java.util.*;

public class Solution {
    record Num(int v) {}

    int pick(Object o, boolean ready) {
        return switch (o) {
            case Integer i when ready -> i;
            case Integer i when (ready) -> i + 1;
            case String s when s.isEmpty() ? true : ready -> 2;
            case String s when s.chars().allMatch(c -> c > 'a') -> s.length();
            default -> 0;
        } + pick("x", !ready);
    }

    List<int[]> pairs(int[] numbers, String[] words, int unit) {
        List<int[]> pairs = Arrays.asList(numbers, new int[]{1, 2});
        pairs = List.of(numbers);
        int first = List.of(numbers).get(0)[0] + Arrays.asList(words).get(0).length();
        Runnable late = switch (unit) {
            case 1 -> () -> System.out.println(first);
            default -> () -> {};
        };
        Runnable old;
        switch (unit) {
            case 1:
                old = () -> late.run();
                break;
            default:
                old = late;
        }
        old.run();
        return pairs;
    }

    String text(Object o, Object p) {
        if (o instanceof Num(int a) && p instanceof Num(int b) && a > b)
            return a + switch (b) { case 1 -> ">"; default -> ">="; } + b;
        for (int i = 0; i < 2; i++)
            new Object() { void say(int n) { System.out.println(n); } }.say(i);
        while (!(o instanceof String s)) {
            o = o.toString();
        }
        return s.trim();
    }
}
`,
  finals: `public class Solution {
    final int size;
    final String label;

    Solution(int n) {
        if (n > 0) size = n;
        else size = 1;
        label = "s" + size;
    }

    Solution() {
        this(3);
    }

    int pick(int x, boolean big) {
        final String text;
        if (big) {
            text = "a";
        } else {
            text = "b";
        }
        final int more;
        if (x > 1) more = 1;
        else if (x > 0) more = 2;
        else more = 3;
        final int kind;
        switch (x) {
            case 1:
                kind = 1;
                break;
            case 2:
                kind = 2;
                break;
            default:
                kind = 3;
        }
        final int read;
        try {
            read = Integer.parseInt(text);
        } catch (NumberFormatException e) {
            return more;
        }
        final int[] box = new int[1];
        box[0] = kind;
        for (final int v : box) box[0] += v;
        return text.length() + more + kind + read + size + label.length();
    }
}
`,
};

describe('Java diagnostics on valid code', () => {
  it.each(Object.entries(programs))(
    'reports no errors in %s',
    (_name, code) => {
      expect(
        diagnose(code).map(
          ({ from, to, message }) => `[${code.slice(from, to)}] ${message}`,
        ),
      ).toEqual([]);
    },
  );
});
