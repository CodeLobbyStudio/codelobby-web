class B {
    int[][] grid = {
            {1, 2},
            {3, 4}
    };
    int[][] other = new int[][]{
            {1, 2},
            {3, 4},
    };
    String text = """
        Hello
          world
        """;

    void a(int n) {
        switch (n) {
            case 1: {
                a(2);
                break;
            }
            case 2:
                if (n > 1) {
                    a(3);
                }
                break;
            default:
                a(4);
        }
        switch (n) {
            case 1 -> a(1);
            case 2 -> {
                a(2);
            }
            default -> {
            }
        }
        int k = new int[]{1, 2}[0];
        Thread t = new Thread(() -> {
            a(1);
            a(2);
        });
        Thread u = new Thread(new Runnable() {
            public void run() {
                a(1);
            }
        });
        run(() -> {
            a(1);
        }, () -> {
            a(2);
        });
        if (n == 1) a(1);
        else a(2);
        if (n == 1) return;
        for (; ; ) {
            break;
        }
        int x = n > 0 ? 1 :
                2;
        Object o = (Runnable) () -> a(1);
        String s = "a" +
                "b" +
                "c";
        s = s.trim()
                .strip();
        assert n > 0 :
                "bad";
        if (o instanceof String str
                && str.isEmpty()) {
            a(1);
        }
        executor.submit(
                () -> {
                    a(1);
                });
        int value = Math.max(
                Math.min(
                        1,
                        2),
                3);
        {
            int inner = 1;
        }
        ;
        while (true) {
        }
    }

    List<Integer> list() {
        return Stream.of(1, 2, 3)
                .map(i -> i + 1)
                .collect(Collectors.toMap(
                        i -> i,
                        i -> {
                            return i;
                        }
                ));
    }

    static <A, B> Map<A, B> generic(Map<A, B> map) {
        for (Map.Entry<A, B> entry : map.entrySet())
            System.out.println(entry);
        if (map.isEmpty())
            for (int i = 0; i < 2; i++) {
                a(i);
            }
        else
            a(2);
        try {
            a(1);
        } catch (Exception e) {
            a(2);
        }
        return map;
    }
}
