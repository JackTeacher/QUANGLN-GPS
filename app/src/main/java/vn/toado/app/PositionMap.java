package vn.toado.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.MotionEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.IOException;

final class PositionMap extends WebView {
    interface Listener { void onPick(double latitude, double longitude, String simulationName); }

    private static final String HOST = "appassets.androidplatform.net";
    private static final String PAGE = "https://" + HOST + "/map/index.html";
    private final Listener listener;
    private final java.util.function.Consumer<String> action;
    private boolean mocking;
    private String simulatedFix = "null";
    private String updateVersion = "";
    private double latitude, longitude, centerLat, centerLon, zoom;
    private String mapStyle;
    private boolean ready, night, pendingSimulationSearch;

    @SuppressLint("SetJavaScriptEnabled")
    PositionMap(Context context, double lat, double lon, String style, Bundle state, Listener listener,
                java.util.function.Consumer<String> action) {
        super(context);
        this.listener = listener;
        night = (context.getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        setBackgroundColor(night ? 0xff0d1b20 : 0xffe7eee9);
        this.action = action;
        latitude = lat;
        longitude = lon;
        centerLat = state == null ? lat : state.getDouble("mapLat", lat);
        centerLon = state == null ? lon : state.getDouble("mapLon", lon);
        zoom = state == null ? 16 : state.getDouble("mapZoom", 16);
        mapStyle = style;
        getSettings().setUserAgentString(getSettings().getUserAgentString()
                + " QUANGLN-GPS/" + BuildConfig.VERSION_NAME + " (" + BuildConfig.APPLICATION_ID + ")");
        getSettings().setJavaScriptEnabled(true);
        getSettings().setDomStorageEnabled(true);
        getSettings().setAllowFileAccess(false);
        getSettings().setAllowContentAccess(false);
        setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                String path = uri.getPath();
                if (path == null || !path.matches("/map/((vendor|vn|drive)/)?[a-zA-Z0-9_-]+\\.(js|css|html|json|bin)"))
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                String type = path.endsWith(".bin") ? "application/octet-stream" : path.endsWith(".json") ? "application/json" : path.endsWith(".js") ? "application/javascript"
                        : path.endsWith(".css") ? "text/css" : "text/html";
                try {
                    WebResourceResponse result = new WebResourceResponse(type, path.endsWith(".bin") ? null : "UTF-8",
                            getContext().getAssets().open(path.substring(1)));
                    // Only bundled scripts may invoke the narrow coordinate bridge.
                    result.setResponseHeaders(java.util.Collections.singletonMap("Content-Security-Policy",
                            "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                            + "worker-src 'self' blob:; child-src blob:; img-src 'self' https: data: blob:; "
                            + "connect-src 'self' https: blob:; font-src https: data:; frame-src 'none'"));
                    return result;
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (request.hasGesture() && "https".equals(target.getScheme())) {
                    Intent open = new Intent(Intent.ACTION_VIEW, target);
                    if (open.resolveActivity(context.getPackageManager()) != null) context.startActivity(open);
                }
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (!PAGE.equals(url)) return;
                ready = true;
                applyTheme(night);
                android.content.SharedPreferences prefs = context.getSharedPreferences("point", Context.MODE_PRIVATE);
                int dimension = prefs.getInt("dimension", prefs.getBoolean("map3d", false) ? 3 : 2);
                evaluateJavascript("window.startMap(" + latitude + "," + longitude + "," + centerLat
                        + "," + centerLon + "," + zoom + "," + JSONObject.quote(mapStyle) + "," + dimension + ")", null);
                evaluateJavascript("window.initExplore(" + latitude + "," + longitude + "," + mocking + "," + simulatedFix + ")", null);
                updateBadge(updateVersion);
                if (pendingSimulationSearch) searchSimulation();
            }
        });
        addJavascriptInterface(new Bridge(), "PointPicker");
        loadUrl(PAGE);
    }

    private final class Bridge {
        @JavascriptInterface public void searchMap(String query) {
            if (query == null || query.isEmpty() || query.length() > 180) return;
            openMap(Uri.parse("https://www.google.com/maps/search/").buildUpon()
                    .appendQueryParameter("api", "1").appendQueryParameter("query", query).build());
        }
        @JavascriptInterface public void trafficMap(double lat, double lon) {
            if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return;
            Uri url = Uri.parse("https://www.google.com/maps/@").buildUpon()
                    .appendQueryParameter("api", "1").appendQueryParameter("map_action", "map")
                    .appendQueryParameter("center", lat + "," + lon).appendQueryParameter("zoom", "14")
                    .appendQueryParameter("layer", "traffic").build();
            openMap(url);
        }
        @JavascriptInterface public boolean canLocate() {
            return getContext().checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION)
                    == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }
        @JavascriptInterface public void transit(double lat, double lon, double endLat, double endLon) {
            if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && Math.abs(endLat) <= 90 && Math.abs(endLon) <= 180)) return;
            Uri url = Uri.parse("https://www.google.com/maps/dir/").buildUpon().appendQueryParameter("api","1")
                    .appendQueryParameter("origin",lat + "," + lon).appendQueryParameter("destination",endLat + "," + endLon)
                    .appendQueryParameter("travelmode","transit").build();
            openMap(url);
        }
        private void openMap(Uri url) {
            post(() -> {
                if (!isAttachedToWindow()) return;
                try { getContext().startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                catch (android.content.ActivityNotFoundException e) {
                    android.widget.Toast.makeText(getContext(), "Cần trình duyệt hoặc Google Maps.", android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }
        @JavascriptInterface public void exportGPX(String text) {
            if (text != null && text.length() <= 4194304 && text.startsWith("<?xml"))
                post(() -> { if (isAttachedToWindow()) action.accept("saveGPX:" + text); });
        }
        @JavascriptInterface public void action(String name) {
            if (name != null) post(() -> { if (isAttachedToWindow()) action.accept(name); });
        }
        @JavascriptInterface public void viewMode(int mode) {
            if (mode < 2 || mode > 5) return;
            getContext().getSharedPreferences("point", Context.MODE_PRIVATE)
                    .edit().putInt("dimension", mode).apply();
        }
        @JavascriptInterface public void picked(double lat, double lon, String simulationName) {
            if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return;
            post(() -> {
                latitude = lat;
                longitude = lon;
                if (isAttachedToWindow()) listener.onPick(lat, lon, simulationName);
            });
        }
        @JavascriptInterface public void camera(double lat, double lon, double level) {
            if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && level >= 0 && level <= 24)) return;
            post(() -> {
                centerLat = lat;
                centerLon = lon;
                zoom = level;
            });
        }
    }

    void searchSimulation() {
        pendingSimulationSearch = !ready;
        if (!ready) return;
        requestFocus();
        evaluateJavascript("window.searchSimulation()", result -> {
            if (!isAttachedToWindow()) return;
            getContext().getSystemService(android.view.inputmethod.InputMethodManager.class)
                    .showSoftInput(this, android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT);
        });
    }

    void updateBadge(String version) {
        updateVersion = version;
        if (ready) evaluateJavascript("window.setUpdateBadge(" + JSONObject.quote(version) + ")", null);
    }

    void mockState(GpsService service) {
        boolean active = service != null;
        String fix = active && service.localOnly()
                ? "{point:[" + service.longitude + "," + service.latitude + "],speed:" + service.currentSpeed() * 3.6 + "}"
                : "null";
        if (mocking == active && simulatedFix.equals(fix)) return;
        mocking = active;
        simulatedFix = fix;
        if (ready) evaluateJavascript("window.mockChanged(" + active + "," + fix + ")", null);
    }

    void locationError(String text) {
        if (ready) evaluateJavascript("window.locationFailed(" + JSONObject.quote(text) + ")", null);
    }

    void fix(android.location.Location point) {
        if (!ready) return;
        double speed = point.hasSpeed() && point.getSpeed() >= 0 && point.getSpeed() < 150
                && (!point.hasSpeedAccuracy() || point.getSpeedAccuracyMetersPerSecond() < 3)
                ? point.getSpeed() * 3.6 : -1;
        evaluateJavascript("window.deviceFix(" + point.getLatitude() + "," + point.getLongitude() + ","
                + speed + "," + point.getAccuracy() + ")", null);
    }

    void centerOn(double lat, double lon) {
        latitude = centerLat = lat;
        longitude = centerLon = lon;
        zoom = 17;
        if (ready) evaluateJavascript("window.nativePoint(" + lat + "," + lon + ")", null);
    }

    void trackPoint(double lat, double lon) {
        latitude = lat;
        longitude = lon;
        if (ready) evaluateJavascript("window.trackPoint(" + lat + "," + lon + ")", null);
        else {
            centerLat = lat;
            centerLon = lon;
        }
    }

    void applyTheme(boolean dark) {
        night = dark;
        setBackgroundColor(dark ? 0xff0d1b20 : 0xffe7eee9);
        if (ready) evaluateJavascript("window.systemTheme(" + dark + ")", null);
    }

    void useStyle(String style) {
        // Raster styles keep the same name, but their paint changes with night mode.
        mapStyle = style;
        if (ready) evaluateJavascript("window.useBaseMap(" + JSONObject.quote(style) + ")", null);
    }

    void saveCamera(Bundle state) {
        state.putDouble("mapZoom", zoom);
        state.putDouble("mapLat", centerLat);
        state.putDouble("mapLon", centerLon);
    }

    @Override public boolean onTouchEvent(MotionEvent event) {
        if (event.getActionMasked() == MotionEvent.ACTION_DOWN)
            getParent().requestDisallowInterceptTouchEvent(true);
        return super.onTouchEvent(event);
    }
}
