public class D {
    int a(int n) {
        switch (n) {
            case 1:
                n++;
                return 1;
            // after return
            case 2:
                n++;
                // before throw
                throw new X();
                // after throw
            case 3:
                if (n > 1) {
                    return 3;
                }
                // after if
            case 4:
                continue;
                // after continue
            default:
                break;
            // after break
        }
        switch (n) {
            case 1:
                n++;
                // end
        }
        switch (n) {
            case 1 -> n++;
            // between
            case 2 -> n--;
            // end arrow
        }
        return 0;
    }

    void b() {
        String text = "a" + b(
                1
        ) + "c";
        System.out.println("a" +
                "b");
        System.out.println(
                "a"
                        + "b"
        );
        String t = String.format("%s %s",
                "a",
                "b"
                        + "c");
        list.stream().filter(x -> x > 1
                && x < 3).toList();
        list.stream().map(x -> {
            return x;
        }).filter(x -> {
            return true;
        }).toList();
        foo.bar(1).baz(new Runnable() {
            public void run() {
            }
        }, 2);
        var x = foo
                .bar(a -> {
                    b();
                })
                .baz();
        if (a) {
            b();
        } else if (c) {
            b();
        } else
            b();
        if (a) b();
        else if (c)
            b();
        else {
            b();
        }
        for (int i = 0; i < 3; i++) b();
        while (a) b();
        do b(); while (a);
        do
            b();
        while (a);
        int i = 0, j = 1;
        label:
        while (true) {
            break label;
        }
        Function<Integer, Function<Integer, Integer>> add = p -> q -> {
            return p + q;
        };
        double z = (a
                + b)
                * c;
        double[] w = {1, 2,
                3};
        o = new int[]{
                1, 2
        };
        return;
    }

    @Test
    @DisplayName("x")
    void c() {
        assertEquals(
                1,
                a(1)
        );
        assertThrows(IllegalArgumentException.class, () -> {
            a(1);
        });
        assertThrows(IllegalArgumentException.class,
                () -> a(1));
        assertAll(
                () -> assertEquals(1, 1),
                () -> assertEquals(1, 1)
        );
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        long[] f = new long[n + 1];
        for (int i = 2; i <= n; i++) {
            f[i] = f[i - 1] +
                    f[i - 2];
        }
        System.out.println(
                f[n]);
        StringBuilder sb = new StringBuilder();
        sb.append("a")
                .append("b");
        try {
            b();
        } catch (IOException |
                 RuntimeException e) {
            b();
        }
        boolean ok =
                n > 0 &&
                        n < 3;
        int k =
                n > 0
                        ? 1
                        : 2;
        k = cond1
                ? 1
                : cond2
                ? 2
                : 3;
        List<Integer> l = Arrays.asList(1,
                2,
                3);
        return a ||
                b(1,
                        2);
    }

    // ---- section ----

    /**
     * Doc
     * more
     */
    private int field = 1; // tail

    D() {
    }

    public D(int a, int b,
             int c) {
    }

    private static <T> void swap(T[] arr, int i,
                                 int j) {
        T t = arr[i];
        arr[i] = arr[j];
        arr[j] = t;
    }
}

class Other
        extends D {
    int x;
}

interface Z {
    void a();

    int b(int x,
          int y);

    static int c() {
        return 1;
    }
}
