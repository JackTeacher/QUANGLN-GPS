package vn.toado.app;

public final class WalkingMotionTest {
    private static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    public static void main(String[] args) {
        WalkingMotion motion = new WalkingMotion();
        long time = 1_000_000_000L;
        int steps = 0;
        for (int i = 0; i < 80; i++) {
            time += 20_000_000L;
            steps += motion.detectSteps(time, 9.81);
        }
        check(steps == 0, "stationary");
        for (int i = 0; i < 10; i++) {
            for (int j = 0; j < 25; j++) {
                time += 20_000_000L;
                steps += motion.detectSteps(time, j < 5 ? 7.0 : j < 10 ? 13.0 : 9.81);
            }
            if (i == 0) check(steps == 0, "ignore a single bump");
        }
        check(steps == 10, "paired accelerometer peaks");
        double[] start = {10.76588, 106.66989};
        double[] north = WalkingMotion.advance(start[0], start[1], 0, steps * .7);
        check(Math.abs(north[0] - start[0] - 7 / 111195.0) < 1e-8, "ten steps north");
        check(Math.abs(north[1] - start[1]) < 1e-8, "zero drift east");
        double[] back = WalkingMotion.advance(north[0], north[1], Math.PI, steps * .7);
        check(Math.abs(back[0] - start[0]) < 1e-8, "return to starting point");
        check(WalkingMotion.advance(0, 179.999999, Math.PI / 2, 2)[1] < -179.99, "antimeridian");
        System.out.println("Stationary, sensor peaks, distance and direction passed");
    }
}
