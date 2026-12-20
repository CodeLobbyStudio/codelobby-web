import java.util.*;

public class C {
    @SuppressWarnings({
            "unchecked",
            "rawtypes"
    })
    int a(int n)
            throws Exception {
        int total = n
                + a(
                1,
                2);
        boolean r = n > 0 &&
                a(1) > 2 ||
                a(
                        3
                ) > 1;
        String s = n > 0
                ? a(
                1)
                : b(
                2);
        throw new IllegalStateException(
                "a" +
                        "b" +
                        "c");
    }

    // a comment
    int b(int n, int k) {
        return new Foo(
                n,
                k
        ).bar(n,
                k);
    }

    /* one
     * two */
    int c(List<Integer> list) {
        if (list.isEmpty()) {
            // in if
            return 1;
        }
        // before else
        else {
            return 2;
        }
    }

    int d(int n) {
        switch (n) {
            // first
            case 1:
                // inside
                n++;
                // still

                // about two
            case 2:
                n--;
                /* block */
                break;
        }
        list.stream()
                // why
                .map(x -> x + 1)
                .forEach(x -> list.forEach(y -> {
                    d(x);
                    list.forEach(z -> {
                        d(y);
                    });
                }));
        int q = d(d(d(
                1)));
        d(1,
                () -> {
                    d(2);
                });
        d(1, () -> {
            d(2);
        });
        var map = new TreeMap<Integer, List<String>>(
                Comparator.comparing(x -> x));
        return switch (n) {
            case 1 -> {
                if (n > 0)
                    yield 1;
                yield 2;
            }
            case 2 ->
                3;
            default -> d(
                    1);
        };
    }

    void e() {
        for (int i = 0;
             i < 3;
             i++) {
            e();
        }
        for (String s :
                List.of("a")) {
            e();
        }
        if (true)
            // comment
            e();
        else
            // other
            e();
        try {
            e();
        }
        // after try
        catch (Exception x) {
            e();
        }
        try {
            e();
        } finally {
            e();
        }
        Runnable r =
                () -> {
                    e();
                };
        Runnable k =
                () -> e();
        int[] v = new int[]
                {1, 2};
        e(); // trailing
        // last one
    }

    private static final Map<String, Integer> M = Map.of(
            "a", 1,
            "b", 2
    );
    private static final List<Runnable> L = List.of(
            () -> {
                e();
            },
            new Runnable() {
                public void run() {
                    e();
                }
            }
    );

    <T extends Comparable<T>> T max(
            T a,
            T b
    ) {
        return a.compareTo(b) > 0
                ? a
                : b;
    }

    int f(int a)
    {
        if (a > 0)
        {
            return 1;
        }
        else
        {
            return 2;
        }
    }

    boolean g(int a, int b) {
        if (a == 1 ||
                b == 2 ||
                (a > 3 &&
                        b > 4))
            return true;
        if ((a > 1
                || b > 1)
                && a > b)
            return false;
        while (a > 0
                && b > 0)
            a--;
        return a > 0
                && b > 0
                || a < b;
    }

    int[][] h() {
        return new int[][]{
                {1, 0},
                {0, 1}
        };
    }

    Object i() {
        return new Object() {
            int x = 1;

            @Override
            public String toString() {
                return "x" +
                        x;
            }
        };
    }

    class Node<K,
            V> {
        K k;
        V v;
    }

    int j(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) return new int[]{seen.get(need), i};
            seen.put(nums[i], i);
        }
        int lo = 0, hi = nums.length,
                mid = 0;
        a = b =
                c;
        a[
                0] = 1;
        return -1;
    }
}
