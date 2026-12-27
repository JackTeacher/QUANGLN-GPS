package vn.toado.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

// The foreground lifetime is bound to a user-started, real GPS session.
// DeviceLocation owns the subscription and stops this service on every exit path.
public final class NavigationService extends Service {
    private static final String CHANNEL = "active_navigation";
    private static final String STOP = "vn.toado.app.STOP_NAVIGATION";
    static Runnable endSession;
    private Runnable session;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || endSession == null || STOP.equals(intent.getAction())) {
            if (endSession != null) endSession.run();
            stopSelf();
            return START_NOT_STICKY;
        }
        session = endSession;
        try {
            getSystemService(NotificationManager.class).createNotificationChannel(
                    new NotificationChannel(CHANNEL,"Dẫn đường GPS",NotificationManager.IMPORTANCE_LOW));
            PendingIntent back = PendingIntent.getActivity(this, 760, new Intent(this, MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            PendingIntent stop = PendingIntent.getService(this, 761, new Intent(this, NavigationService.class)
                    .setAction(STOP),PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification notice = new Notification.Builder(this,CHANNEL)
                    .setContentTitle("QUANGLN GPS · Đang theo dõi vị trí")
                    .setContentText("Chạm để mở lại bản đồ").setSmallIcon(R.drawable.update_icon)
                    .setContentIntent(back).setOnlyAlertOnce(true).setOngoing(true)
                    .setCategory(android.os.Build.VERSION.SDK_INT >= 28
                            ? Notification.CATEGORY_NAVIGATION : Notification.CATEGORY_SERVICE)
                    .addAction(new Notification.Action.Builder(null,"Dừng GPS",stop).build()).build();
            startForeground(761,notice);
        } catch (RuntimeException e) {
            if (endSession != null) endSession.run();
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        if (session != null && endSession == session) session.run();
        super.onDestroy();
    }
}
