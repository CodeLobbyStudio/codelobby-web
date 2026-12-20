package demo;

import java.util.*;
import java.util.function.*;
import java.util.stream.*;

/**
 * Doc.
 *
 * @param <T> type
 */
@SuppressWarnings("all")
public class Demo<T extends Comparable<T>>
        extends Base<T>
        implements Runnable,
        Comparable<Demo<T>> {
    private static final int[] VALUES = {
            1, 2,
            3
    };
    private final Map<String, List<Integer>> map =
            new HashMap<>();
    private final Runnable task = () -> {
        System.out.println("x");
    };

    static {
        VALUES[0] = 4;
    }

    {
        map.put("a", List.of(1));
    }

    public Demo(int first,
                String second) {
        this(first);
    }

    Demo(
            int only
    ) {
        super();
    }

    @Override
    @Deprecated
    public <R> List<R> run(Function<T, R> mapper,
                           int count, String name) throws IllegalStateException,
            java.io.IOException {
        // comment
        List<R> list = stream()
                .filter(x -> x != null)
                .map(x -> {
                    if (x.hashCode() > 0)
                        return mapper.apply(x);
                    else
                        return null;
                })
                .toList();
        for (int i = 0; i < 3; i++)
            for (int j = 0; j < 3; j++)
                if (i == j)
                    System.out.println(i);
                else if (i > j)
                    System.out.println(j);
                else {
                    System.out.println();
                }
        /*
         * block
         */
        do {
            count--;
        } while (count > 0);
        while (count < 10)
            count++;
        try (var in = open();
             var out = open()) {
            in.read();
        } catch (RuntimeException | Error e) {
            throw e;
        } finally {
            close();
        }
        outer:
        for (T t : this) {
            switch (count) {
                case 1:
                case 2:
                    count++;
                    break;
                // before default
                default:
                    break outer;
            }
        }
        String text = switch (count) {
            case 1 -> "one";
            case 2, 3 -> {
                yield "two";
            }
            default -> throw new IllegalStateException(
                    "no");
        };
        int sum = count
                + 1
                + call(
                1,
                2
        );
        boolean ok = count > 0
                && sum > 0
                ? true
                : false;
        Comparator<T> c = new Comparator<T>() {
            @Override
            public int compare(T a, T b) {
                return a.compareTo(b);
            }
        };
        call(1,
                2);
        list.forEach(x ->
                System.out.println(x));
        synchronized (this) {
            count++;
        }
        if (count > 0
                && sum > 1) {
            count = 0;
        } else {
            count = 1;
        }
        return list;
        // last
    }

    enum Color {
        RED("r"),
        GREEN("g") {
            @Override
            String code() {
                return "x";
            }
        },
        BLUE("b");

        private final String code;

        Color(String code) {
            this.code = code;
        }

        String code() {
            return code;
        }
    }

    enum Small {
        A, B,
        C
    }

    record Point(int x, int y) {
        Point {
            if (x < 0) {
                throw new IllegalArgumentException();
            }
        }

        static Point of(int x) {
            return new Point(x, x);
        }
    }

    record Wide(int x,
                int y)
            implements Comparable<Wide> {
        public int compareTo(Wide o) {
            return 0;
        }
    }

    interface Shape {
        double area();

        default double twice() {
            return area() * 2;
        }
    }

    @interface Mark {
        int value() default 1;
    }

    abstract int nothing(int a,
                         int b);
}
