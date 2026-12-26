package vn.toado.app;

import java.util.concurrent.TimeUnit;

final class UpdatePolicy {
    static final long INTERVAL = TimeUnit.HOURS.toMillis(6);
    static final long OPEN_INTERVAL = TimeUnit.MINUTES.toMillis(5);
    static final long SNOOZE = TimeUnit.HOURS.toMillis(24);
    private static final long RETRY = TimeUnit.MINUTES.toMillis(30);

    private UpdatePolicy() { }

    static boolean due(long now, long checked, long attempted) {
        return elapsed(now, checked, INTERVAL) && elapsed(now, attempted, RETRY);
    }

    static boolean dueOnOpen(long now, long checked, long attempted) {
        return elapsed(now, checked, OPEN_INTERVAL) && elapsed(now, attempted, OPEN_INTERVAL);
    }

    static boolean shouldPrompt(boolean visible, int available, int shown, boolean tracking) {
        return visible && available != shown && !tracking;
    }

    private static boolean elapsed(long now, long previous, long interval) {
        return previous == 0 || now < previous || now - previous >= interval;
    }

    static boolean visible(boolean enabled, int installed, int available, int skipped,
                           int later, long remindAt, long now) {
        return enabled && available > installed && skipped != available
                && (later != available || now >= remindAt || remindAt - now > SNOOZE);
    }
}
