package vn.toado.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

// Only the visible map may hold a real location subscription.
final class DeviceLocation implements LocationListener {
    private final LocationManager manager;
    private final PositionMap map;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean running, continuous;
    private long lastGps;
    private final Runnable timeout = () -> fail("Chưa có tín hiệu GPS đủ chính xác. Hãy thử lại ở nơi thoáng.");

    DeviceLocation(Context context, PositionMap map) {
        manager = context.getSystemService(LocationManager.class);
        this.map = map;
    }

    @SuppressLint("MissingPermission")
    void start(boolean track) {
        stop();
        if (GpsService.active != null) {
            fail("Hãy dừng giả lập GPS để dùng vị trí thật.");
            return;
        }
        continuous = track;
        lastGps = 0;
        try {
            for (String provider : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                if (manager.isProviderEnabled(provider)) {
                    manager.requestLocationUpdates(provider, 1000, 0, this, Looper.getMainLooper());
                    running = true;
                }
            }
            if (!running) fail("Hãy bật Vị trí trên điện thoại rồi thử lại.");
            else {
                map.setKeepScreenOn(track);
                handler.postDelayed(timeout, 25000);
            }
        } catch (SecurityException | IllegalArgumentException e) {
            fail("Không thể định vị. Kiểm tra quyền vị trí và thử lại.");
        }
    }

    boolean isTracking() { return running && continuous; }

    boolean stop() {
        handler.removeCallbacks(timeout);
        if (!running) return false;
        running = false;
        map.setKeepScreenOn(false);
        manager.removeUpdates(this);
        return true;
    }

    private void fail(String text) {
        stop();
        map.locationError(text);
    }

    @Override public void onLocationChanged(Location location) {
        if (!running) return;
        if (GpsService.active != null || location.isFromMockProvider()) {
            fail("Phát hiện vị trí giả lập. Hãy tắt giả lập và định vị lại.");
            return;
        }
        long now = SystemClock.elapsedRealtime();
        if (!location.hasAccuracy() || location.getAccuracy() > (continuous ? 35 : 65)
                || now - location.getElapsedRealtimeNanos() / 1000000 > 6000) return;
        if (LocationManager.GPS_PROVIDER.equals(location.getProvider())) lastGps = now;
        else if (lastGps > 0 && now - lastGps < 5000) return;
        handler.removeCallbacks(timeout);
        if (!continuous) stop();
        else handler.postDelayed(timeout, 15000);
        map.fix(location);
    }

    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
    @Override public void onProviderEnabled(String provider) { }
    @Override public void onProviderDisabled(String provider) { }
}
