package vn.toado.app;

public final class UpdatePolicyTest {
    private static void expect(boolean condition) {
        if (!condition) throw new AssertionError();
    }

    public static void main(String[] args) {
        long now = 1_800_000_000_000L;
        expect(UpdatePolicy.due(now, 0, 0));
        expect(!UpdatePolicy.due(now, now-UpdatePolicy.INTERVAL+1, 0));
        expect(UpdatePolicy.due(now, now-UpdatePolicy.INTERVAL, 0));
        expect(!UpdatePolicy.due(now, 0, now-60_000));
        expect(UpdatePolicy.due(now, 0, now-1_800_000));
        expect(UpdatePolicy.due(now, now+5, now+5));
        expect(!UpdatePolicy.visible(false, 9, 10, 0, 0, 0, now));
        expect(!UpdatePolicy.visible(true, 10, 10, 0, 0, 0, now));
        expect(!UpdatePolicy.visible(true, 10, 9, 0, 0, 0, now));
        expect(!UpdatePolicy.visible(true, 9, 10, 10, 0, 0, now));
        expect(UpdatePolicy.visible(true, 9, 11, 10, 0, 0, now));
        long at = now + UpdatePolicy.SNOOZE;
        expect(!UpdatePolicy.visible(true, 9, 10, 0, 10, at, now));
        expect(!UpdatePolicy.visible(true, 9, 10, 0, 10, at, at-1));
        expect(UpdatePolicy.visible(true, 9, 10, 0, 10, at, at));
        expect(UpdatePolicy.visible(true, 9, 11, 0, 10, at, now));
        System.out.println("Update policy checks passed");
    }
}
