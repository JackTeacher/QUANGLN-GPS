package vn.toado.app;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.PowerManager;
import android.os.SystemClock;

/** Uses sensors independent of GPS, which is overridden during a mock session. */
final class WalkingTracker implements SensorEventListener {
    interface Listener { void onSteps(int count, double headingRad, long timeNs); }

    private final Context context;
    private final SensorManager sensors;
    private final Listener listener;
    private final WalkingMotion motion = new WalkingMotion();
    private final float[] matrix = new float[9];
    private final float[] gravity = new float[3];
    private final float[] magnetic = new float[3];
    private final PowerManager.WakeLock wakeLock;
    private boolean running, hardwareSteps, rotationVector;
    private long lastHeading, acceptAfter;
    private double east, north;

    WalkingTracker(Context context, Listener listener) {
        this.context = context;
        this.listener = listener;
        sensors = context.getSystemService(SensorManager.class);
        wakeLock = context.getSystemService(PowerManager.class)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "QUANGLN GPS:Walking");
        wakeLock.setReferenceCounted(false);
    }

    static boolean needsPermission(Context context) {
        return Build.VERSION.SDK_INT >= 29
                && context.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION)
                    != PackageManager.PERMISSION_GRANTED
                && context.getSystemService(SensorManager.class)
                    .getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) != null;
    }

    private boolean register(int type, int delay) {
        Sensor sensor = sensors.getDefaultSensor(type);
        return sensor != null && sensors.registerListener(this, sensor, delay);
    }

    String start() {
        try {
            rotationVector = register(Sensor.TYPE_ROTATION_VECTOR, SensorManager.SENSOR_DELAY_GAME)
                    || register(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR, SensorManager.SENSOR_DELAY_GAME);
            if (!rotationVector && !register(Sensor.TYPE_MAGNETIC_FIELD, SensorManager.SENSOR_DELAY_GAME))
                return "Máy thiếu cảm biến hướng. Hãy dùng chế độ Cố định.";
            hardwareSteps = !needsPermission(context)
                    && register(Sensor.TYPE_STEP_DETECTOR, SensorManager.SENSOR_DELAY_NORMAL);
            if ((!hardwareSteps || !rotationVector)
                    && !register(Sensor.TYPE_ACCELEROMETER, SensorManager.SENSOR_DELAY_GAME))
                return "Chưa thể đo bước chân. Kiểm tra quyền Hoạt động thể chất hoặc chọn Cố định.";
            acceptAfter = SystemClock.elapsedRealtimeNanos();
            running = true;
            keepAwake();
            return null;
        } catch (RuntimeException e) {
            return "Không mở được cảm biến. Hãy kiểm tra quyền Hoạt động thể chất.";
        } finally {
            if (!running) stop();
        }
    }

    // Keep non-wakeup sensors delivering samples when the screen turns off.
    void keepAwake() {
        if (running) wakeLock.acquire(10 * 60_000L);
    }

    void stop() {
        running = false;
        sensors.unregisterListener(this);
        if (wakeLock.isHeld()) wakeLock.release();
    }

    boolean hasHeading() {
        return lastHeading != 0 && SystemClock.elapsedRealtimeNanos() - lastHeading < 3_000_000_000L;
    }

    boolean usesHardwareSteps() { return hardwareSteps; }

    @Override public void onSensorChanged(SensorEvent event) {
        sample(event.sensor.getType(), event.values, event.timestamp);
    }

    void sample(int type, float[] values, long timeNs) {
        if (!running || timeNs < acceptAfter) return;
        int count = 0;
        switch (type) {
            case Sensor.TYPE_STEP_DETECTOR:
                count = 1;
                break;
            case Sensor.TYPE_ROTATION_VECTOR:
            case Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR:
                SensorManager.getRotationMatrixFromVector(matrix, values);
                updateHeading(timeNs);
                break;
            case Sensor.TYPE_MAGNETIC_FIELD:
                System.arraycopy(values, 0, magnetic, 0, 3);
                if (SensorManager.getRotationMatrix(matrix, null, gravity, magnetic))
                    updateHeading(timeNs);
                break;
            case Sensor.TYPE_ACCELEROMETER:
                if (!rotationVector) {
                    for (int i = 0; i < 3; i++) gravity[i] += 0.1f * (values[i] - gravity[i]);
                    if (SensorManager.getRotationMatrix(matrix, null, gravity, magnetic))
                        updateHeading(timeNs);
                }
                if (!hardwareSteps) {
                    float x = values[0], y = values[1], z = values[2];
                    count = motion.detectSteps(timeNs, Math.sqrt(x * x + y * y + z * z));
                }
                break;
        }
        if (count > 0 && hasHeading()) listener.onSteps(count, Math.atan2(east, north), timeNs);
    }

    private void updateHeading(long timestamp) {
        // The device's top edge is +Y. Ignore vertical poses and average unit
        // vectors to smooth compass jitter across the north (359°/0°) boundary.
        double length = Math.hypot(matrix[1], matrix[4]);
        if (!(length > 0.25)) {
            lastHeading = 0;
            return;
        }
        double weight = lastHeading == 0 || timestamp - lastHeading > 500_000_000L ? 1 : 0.18;
        east += weight * (matrix[1] / length - east);
        north += weight * (matrix[4] / length - north);
        lastHeading = timestamp;
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }
}
