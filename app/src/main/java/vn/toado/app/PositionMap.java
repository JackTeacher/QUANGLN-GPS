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
    interface Listener { void onPick(double latitude, double longitude); }

    private static final String HOST = "appassets.androidplatform.net";
    private static final String PAGE = "https://" + HOST + "/map/index.html";
    private final Listener listener;
    private double latitude, longitude, centerLat, centerLon, zoom;
    private String mapStyle;
    private boolean ready;

    @SuppressLint("SetJavaScriptEnabled")
    PositionMap(Context context, double lat, double lon, String style, Bundle state, Listener listener) {
        super(context);
        this.listener = listener;
        latitude = lat;
        longitude = lon;
        centerLat = state == null ? lat : state.getDouble("mapLat", lat);
        centerLon = state == null ? lon : state.getDouble("mapLon", lon);
        zoom = state == null ? 16 : state.getDouble("mapZoom", 16);
        mapStyle = style;
        getSettings().setUserAgentString(getSettings().getUserAgentString()
                + " QUANGLN-GPS/" + BuildConfig.VERSION_NAME + " (" + BuildConfig.APPLICATION_ID + ")");
        getSettings().setJavaScriptEnabled(true);
        getSettings().setAllowFileAccess(false);
        getSettings().setAllowContentAccess(false);
        setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                String path = uri.getPath();
                if (path == null || !path.matches("/map/(vendor/)?[a-zA-Z0-9_-]+\\.(js|css|html)"))
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                String type = path.endsWith(".js") ? "application/javascript"
                        : path.endsWith(".css") ? "text/css" : "text/html";
                try {
                    WebResourceResponse result = new WebResourceResponse(type, "UTF-8",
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
                boolean threeD = context.getSharedPreferences("point", Context.MODE_PRIVATE)
                        .getBoolean("map3d", false);
                evaluateJavascript("window.startMap(" + latitude + "," + longitude + "," + centerLat
                        + "," + centerLon + "," + zoom + "," + JSONObject.quote(mapStyle) + "," + threeD + ")", null);
            }
        });
        addJavascriptInterface(new Bridge(), "PointPicker");
        loadUrl(PAGE);
    }

    private final class Bridge {
        @JavascriptInterface public void viewMode(boolean enabled) {
            getContext().getSharedPreferences("point", Context.MODE_PRIVATE)
                    .edit().putBoolean("map3d", enabled).apply();
        }
        @JavascriptInterface public void picked(double lat, double lon) {
            if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return;
            post(() -> {
                latitude = lat;
                longitude = lon;
                listener.onPick(lat, lon);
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

    void centerOn(double lat, double lon) {
        centerOn(lat, lon, false);
    }

    void centerOn(double lat, double lon, boolean zoomToPlace) {
        latitude = centerLat = lat;
        longitude = centerLon = lon;
        if (zoomToPlace) zoom = 17;
        if (ready) evaluateJavascript("window.centerOn(" + lat + "," + lon
                + (zoomToPlace ? "," + zoom : "") + ")", null);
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

    void useStyle(String style) {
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
