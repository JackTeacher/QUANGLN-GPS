package vn.toado.app;

import android.app.AppOpsManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.location.provider.ProviderProperties;
import android.location.Location;
import android.location.LocationManager;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import java.util.Locale;

public class GpsService extends Service {
    static final String LOCAL = "localSimulation";
    static final String LAT = "lat", LON = "lon";
    static final String WALK = "walking", STRIDE = "stepCm";
    static final int DEFAULT_STEP_CM = 70;
    private static final String GPS = LocationManager.GPS_PROVIDER;
    private static final String CHANNEL = "gps_session";
    private static final String STOP = "vn.toado.app.STOP";
    // Activity callbacks and service commands both run on the main looper.
    static GpsService active;
    static Runnable stateChanged;
    static String lastError;
    double latitude, longitude;
    private WalkingTracker tracker;
    private int stepCount;
    private long distanceCm;
    private long nextWakeRenewal;
    private long lastMoveNs;
    private boolean headingAvailable;
    private long lastStepNs;
    private float speed, bearing;
    private LocationManager manager;
    private boolean installed;
    private boolean local;
    boolean localOnly() { return local; }
    float currentSpeed() {
        return lastStepNs != 0 && SystemClock.elapsedRealtimeNanos() - lastStepNs < 1_600_000_000L ? speed : 0;
    }
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!publish()) return;
            if (tracker != null) {
                if (SystemClock.elapsedRealtime() >= nextWakeRenewal) {
                    tracker.keepAwake();
                    nextWakeRenewal = SystemClock.elapsedRealtime() + 300_000;
                }
                if (headingAvailable != tracker.hasHeading()) {
                    headingAvailable = tracker.hasHeading();
                    changed();
                }
            }
            handler.postDelayed(this, 1000);
        }
    };

    static boolean selected(Context context) {
        AppOpsManager ops = context.getSystemService(AppOpsManager.class);
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_MOCK_LOCATION, Process.myUid(),
                context.getPackageName()) == AppOpsManager.MODE_ALLOWED;
    }

    @Override public void onCreate() {
        super.onCreate();
        getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel(CHANNEL, "Phiên GPS giả lập", NotificationManager.IMPORTANCE_LOW));
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || STOP.equals(intent.getAction())) {
            finishSession(null);
            return START_NOT_STICKY;
        }
        if (active == this) return START_NOT_STICKY;
        local = intent.getBooleanExtra(LOCAL, true);
        startForeground(1, notification());
        latitude = intent.getDoubleExtra(LAT, Double.NaN);
        longitude = intent.getDoubleExtra(LON, Double.NaN);
        lastError = null;
        try {
            if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180))
                throw new IllegalArgumentException();
            if (!local && !selected(this)) throw new SecurityException();
            if (!configureWalking(intent.getBooleanExtra(WALK, false))) {
                finishSession(lastError);
                return START_NOT_STICKY;
            }
            if (!local) {
                manager = getSystemService(LocationManager.class);
                manager.addTestProvider(GPS, false, true, false, false, true, true, true,
                        ProviderProperties.POWER_USAGE_LOW, ProviderProperties.ACCURACY_FINE);
                installed = true;
                manager.setTestProviderEnabled(GPS, true);
            }
            active = this;
            handler.removeCallbacks(tick);
            if (!local || walking()) tick.run();
            changed();
        } catch (SecurityException e) {
            finishSession(local ? "Không mở được mô phỏng trong ứng dụng." : "Hãy chọn " + getString(R.string.app_name)
                    + " làm ứng dụng vị trí giả trong Tùy chọn nhà phát triển.");
        } catch (RuntimeException e) {
            finishSession("Thiết bị chưa thể khởi tạo GPS giả lập. Hãy kiểm tra cài đặt vị trí.");
        }
        return START_NOT_STICKY;
    }

    void move(double lat, double lon) {
        latitude = lat;
        longitude = lon;
        lastMoveNs = SystemClock.elapsedRealtimeNanos();
        lastStepNs = 0;
        if (local) changed();
        else publish();
    }

    boolean walking() { return tracker != null; }

    boolean configureWalking(boolean enable) {
        lastError = null;
        if (enable == walking()) return true;
        if (enable) {
            WalkingTracker next = new WalkingTracker(this, this::walk);
            lastError = next.start();
            if (lastError != null) return false;
            tracker = next;
            nextWakeRenewal = SystemClock.elapsedRealtime() + 300_000;
            headingAvailable = false;
            stepCount = 0;
            distanceCm = 0;
        } else {
            tracker.stop();
            tracker = null;
        }
        lastStepNs = 0;
        if (local && active == this) {
            handler.removeCallbacks(tick);
            if (walking()) tick.run();
        } else if (installed) publish();
        return true;
    }

    private void walk(int count, double headingRad, long timeNs) {
        if (!walking() || timeNs <= lastMoveNs || timeNs <= lastStepNs) return;
        int length = getSharedPreferences("point", MODE_PRIVATE).getInt(STRIDE, DEFAULT_STEP_CM);
        double metres = count * length / 100.0;
        double[] point = WalkingMotion.advance(latitude, longitude, headingRad, metres);
        latitude = point[0];
        longitude = point[1];
        stepCount += count;
        distanceCm += (long) count * length;
        long interval = timeNs - lastStepNs;
        speed = lastStepNs > 0 && interval > 0 && interval < 2_000_000_000L
                ? (float) Math.min(4, metres * 1e9 / interval) : 0;
        bearing = (float) ((Math.toDegrees(headingRad) + 360) % 360);
        lastStepNs = timeNs;
        headingAvailable = true;
        if (publish()) changed();
    }

    String walkingStatus() {
        if (!headingAvailable) return "Đang chờ hướng · Cầm điện thoại gần nằm ngang";
        String source = tracker.usesHardwareSteps() ? "Cảm biến bước" : "Gia tốc kế";
        return String.format(Locale.getDefault(), "%s · %d bước · %.1f m", source, stepCount, distanceCm / 100.0);
    }

    private boolean publish() {
        // In-app simulation never installs, queries or publishes to a system provider.
        if (local) return true;
        try {
            if (!selected(this)) throw new SecurityException();
            Location fix = new Location(GPS);
            fix.setLatitude(latitude);
            fix.setLongitude(longitude);
            fix.setAccuracy(3f);
            if (lastStepNs != 0 && SystemClock.elapsedRealtimeNanos() - lastStepNs < 1_600_000_000L) {
                fix.setSpeed(speed);
                fix.setBearing(bearing);
            } else {
                fix.setSpeed(0);
            }
            fix.setTime(System.currentTimeMillis());
            fix.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
            manager.setTestProviderLocation(GPS, fix);
            return true;
        } catch (RuntimeException e) {
            finishSession("Phiên đã dừng. Kiểm tra ứng dụng vị trí giả đã chọn và bật lại phiên.");
            return false;
        }
    }

    private Notification notification() {
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP), flags);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, GpsService.class)
                .setAction(STOP), flags);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setContentTitle(local ? "Mô phỏng trong QUANGLN GPS" : "Đang phát GPS giả lập")
                .setContentText(local ? "Vị trí của ứng dụng khác không thay đổi." : "Chạm để điều chỉnh tọa độ.")
                .setContentIntent(open).setOngoing(true)
                .addAction(new Notification.Action.Builder(null, local ? "Dừng mô phỏng" : "Dừng phát", stop).build()).build();
    }

    void finishSession(String error) {
        lastError = error;
        cleanUp();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
        changed();
    }

    private void cleanUp() {
        handler.removeCallbacks(tick);
        if (tracker != null) {
            tracker.stop();
            tracker = null;
        }
        if (active == this && !local) {
            getSharedPreferences("point", MODE_PRIVATE).edit()
                    .putLong("latitude", Double.doubleToRawLongBits(latitude))
                    .putLong("longitude", Double.doubleToRawLongBits(longitude)).apply();
        }
        if (installed) {
            try {
                manager.removeTestProvider(GPS);
            } catch (SecurityException | IllegalArgumentException ignored) {
                // Android can revoke the app op or remove the provider externally.
            }
            installed = false;
        }
        if (active == this) active = null;
    }

    private static void changed() {
        if (stateChanged != null) stateChanged.run();
    }

    @Override public void onDestroy() {
        cleanUp();
        changed();
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
