package vn.toado.app;

/** Sensor-independent step filtering and short geodesic displacements. */
final class WalkingMotion {
    private static final double EARTH_RADIUS_M = 6371008.8;
    private double gravity = Double.NaN;
    private double filtered;
    private long lastSample, lastPeak;
    private boolean armed, walking;

    // Fallback when the phone has no step detector. Require a pair of plausible
    // peaks to start, so a single bump when picking up the phone is ignored.
    int detectSteps(long timeNs, double magnitude) {
        double dt = (timeNs - lastSample) / 1e9;
        lastSample = timeNs;
        if (Double.isNaN(gravity) || dt > 0.5 || dt <= 0) {
            gravity = magnitude;
            filtered = 0;
            lastPeak = 0;
            armed = walking = false;
            return 0;
        }
        gravity += dt / (0.7 + dt) * (magnitude - gravity);
        filtered += dt / (0.045 + dt) * (magnitude - gravity - filtered);
        if (filtered < -0.45) armed = true;
        if (!armed || filtered < 0.9) return 0;
        armed = false;
        long gap = timeNs - lastPeak;
        if (lastPeak != 0 && gap < 280_000_000L) return 0;
        boolean consecutive = lastPeak != 0 && gap <= 1_300_000_000L;
        lastPeak = timeNs;
        int count = consecutive ? (walking ? 1 : 2) : 0;
        walking = consecutive;
        return count;
    }

    static double[] advance(double lat, double lon, double headingRad, double metres) {
        double arc = metres / EARTH_RADIUS_M;
        double phi = Math.toRadians(lat);
        double sinPhi = Math.sin(phi);
        double cosPhi = Math.cos(phi);
        double nextSin = sinPhi * Math.cos(arc) + cosPhi * Math.sin(arc) * Math.cos(headingRad);
        double nextLat = Math.asin(Math.max(-1, Math.min(1, nextSin)));
        double deltaLon = Math.atan2(Math.sin(headingRad) * Math.sin(arc),
                cosPhi * Math.cos(arc) - sinPhi * Math.sin(arc) * Math.cos(headingRad));
        return new double[]{Math.toDegrees(nextLat), (lon + Math.toDegrees(deltaLon) + 540) % 360 - 180};
    }
}
