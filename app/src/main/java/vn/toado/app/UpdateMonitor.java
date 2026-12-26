package vn.toado.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.io.IOException;
import org.json.JSONException;

final class UpdateMonitor {
    static final String OPEN = BuildConfig.APPLICATION_ID + ".SHOW_UPDATE";
    static final String CHANNEL = "app_updates";
    private static final int JOB = 1101, NOTICE = 1102;
    private final Context context;
    private final NotificationManager notifications;
    final SharedPreferences prefs;

    UpdateMonitor(Context app) {
        context = app.getApplicationContext();
        notifications = context.getSystemService(NotificationManager.class);
        prefs = context.getSharedPreferences("updates", Context.MODE_PRIVATE);
    }

    boolean enabled() { return prefs.getBoolean("automatic", true); }

    void schedule() {
        notifications.createNotificationChannel(new NotificationChannel(CHANNEL,
                "Cập nhật ứng dụng", NotificationManager.IMPORTANCE_LOW));
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        if (!enabled()) {
            jobs.cancel(JOB);
            notifications.cancel(NOTICE);
            return;
        }
        if (jobs.getPendingJob(JOB) == null) {
            jobs.schedule(new JobInfo.Builder(JOB, new ComponentName(context, UpdateJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(UpdatePolicy.INTERVAL)
                    .setPersisted(true).build());
        }
    }

    boolean due() {
        return enabled() && UpdatePolicy.due(System.currentTimeMillis(),
                prefs.getLong("checked", 0), prefs.getLong("attempted", 0));
    }

    // Both callers run on worker threads. Serialize them so opening the app while
    // Android runs a periodic check cannot trigger a second automatic request.
    private static final Object FETCH_LOCK = new Object();
    GitHubRelease fetch(boolean manual) throws IOException, JSONException, InterruptedException {
        synchronized (FETCH_LOCK) {
            if (Thread.currentThread().isInterrupted()) throw new InterruptedException();
            if (!manual && !due()) return null;
            prefs.edit().putLong("attempted", System.currentTimeMillis()).apply();
            GitHubRelease release = GitHubRelease.latest();
            if (Thread.currentThread().isInterrupted()) throw new InterruptedException();
            prefs.edit().putLong("checked", System.currentTimeMillis())
                    .putInt("available", release.code).putString("version", release.version).apply();
            return release;
        }
    }

    String badge() {
        return UpdatePolicy.visible(enabled(), BuildConfig.VERSION_CODE, prefs.getInt("available", 0),
                prefs.getInt("skipped", 0), prefs.getInt("later", 0), prefs.getLong("remindAt", 0),
                System.currentTimeMillis()) ? prefs.getString("version", "") : "";
    }

    boolean allowed() {
        NotificationChannel channel = notifications.getNotificationChannel(CHANNEL);
        return notifications.areNotificationsEnabled() && channel != null
                && channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    // Called on the main thread after a completed check, or when permission changes.
    void announce() {
        String version = badge();
        if (version.isEmpty()) {
            notifications.cancel(NOTICE);
            return;
        }
        int code = prefs.getInt("available", 0);
        if (code == prefs.getInt("notified", 0) || !allowed()) return;
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return;
        Intent show = new Intent(context, MainActivity.class).setAction(OPEN)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(context, NOTICE, show,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.update_icon)
                .setContentTitle("Đã có QUANGLN GPS v" + version)
                .setContentText("Chạm để xem thay đổi và chọn thời điểm cập nhật.")
                .setContentIntent(open).setCategory(Notification.CATEGORY_STATUS)
                .setAutoCancel(true).setOnlyAlertOnce(true).build();
        try {
            notifications.notify(NOTICE, notification);
            prefs.edit().putInt("notified", code).apply();
        } catch (SecurityException ignored) {
            // The in-app badge remains available when notifications are blocked.
        }
    }

    void acknowledge(int code) {
        notifications.cancel(NOTICE);
        prefs.edit().putInt("notified", code).apply();
    }

    void later(int code) {
        prefs.edit().putInt("later", code).putLong("remindAt", System.currentTimeMillis()+UpdatePolicy.SNOOZE)
                .remove("notified").remove("skipped").apply();
        notifications.cancel(NOTICE);
    }

    void skip(int code) {
        prefs.edit().putInt("skipped", code).remove("later").remove("remindAt").apply();
        notifications.cancel(NOTICE);
    }
}
