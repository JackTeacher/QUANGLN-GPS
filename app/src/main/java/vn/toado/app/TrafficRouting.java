package vn.toado.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.text.InputType;
import android.view.View;
import android.webkit.WebResourceResponse;
import android.widget.EditText;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;

// A user-provided key stays in app-private storage and never enters the WebView.
final class TrafficRouting {
    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("traffic", Context.MODE_PRIVATE);
    }

    static boolean enabled(Context context) {
        return !preferences(context).getString("key", "").isEmpty();
    }

    static void settings(Activity activity, PositionMap map) {
        boolean configured = enabled(activity);
        EditText input = new EditText(activity);
        input.setSingleLine();
        input.setHint(configured ? "Nhập khóa mới để thay thế" : "Khóa TomTom Routing API");
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        input.setSaveEnabled(false);
        FrameLayout wrapper = new FrameLayout(activity);
        int pad = Math.round(20 * activity.getResources().getDisplayMetrics().density);
        wrapper.setPadding(pad, 0, pad, 0);
        wrapper.addView(input);
        AlertDialog.Builder builder = new AlertDialog.Builder(activity).setTitle("Giao thông trực tiếp")
                .setMessage((configured ? "Đã lưu khóa trên máy. " : "Tùy chọn cho ô tô và xe máy. ")
                        + "Khi có khóa, hai đầu tuyến được gửi tới TomTom để tính đường theo giao thông lúc xuất phát. "
                        + "Có thể phát sinh phí theo tài khoản TomTom. Khi không có dữ liệu, ứng dụng dùng tuyến OpenStreetMap.")
                .setView(wrapper).setNegativeButton("Đóng", null).setPositiveButton("Lưu", null);
        if (configured) builder.setNeutralButton("Xóa khóa", (d, w) -> {
            preferences(activity).edit().remove("key").apply();
            map.evaluateJavascript("window.trafficChanged()", null);
        });
        AlertDialog dialog = builder.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String key = input.getText().toString().trim();
            if (!key.matches("[A-Za-z0-9._~-]{12,160}")) {
                input.setError("Kiểm tra lại khóa TomTom.");
                return;
            }
            preferences(activity).edit().putString("key", key).apply();
            dialog.dismiss();
            map.evaluateJavascript("window.trafficChanged()", null);
        });
    }

    private static WebResourceResponse response(int status, InputStream stream) {
        return new WebResourceResponse("application/json", "UTF-8", status, status == 200 ? "OK" : "Unavailable",
                Collections.singletonMap("Cache-Control", "no-store"), stream);
    }

    static WebResourceResponse request(Context context, Uri uri) {
        String key = preferences(context).getString("key", "");
        String mode = uri.getQueryParameter("mode"), type = uri.getQueryParameter("type");
        String points = uri.getQueryParameter("points");
        if (key.isEmpty() || mode == null || !mode.matches("car|motorcycle") || type == null
                || !type.matches("eco|shortest|fastest") || points == null
                || !points.matches("-?\\d{1,2}\\.\\d{6},-?\\d{1,3}\\.\\d{6}:-?\\d{1,2}\\.\\d{6},-?\\d{1,3}\\.\\d{6}"))
            return response(400, new ByteArrayInputStream(new byte[0]));
        HttpURLConnection connection = null;
        try {
            URL url = new URL("https://api.tomtom.com/routing/1/calculateRoute/" + points
                    + "/json?traffic=true&departAt=now&maxAlternatives=2&instructionsType=text"
                    + "&computeTravelTimeFor=all&routeType=" + type + "&travelMode=" + mode + "&key=" + Uri.encode(key));
            connection = (HttpURLConnection) url.openConnection();
            connection.setUseCaches(false);
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(6500);
            connection.setReadTimeout(10000);
            int status = connection.getResponseCode();
            if (status == 200) {
                HttpURLConnection active = connection;
                return response(200, new FilterInputStream(active.getInputStream()) {
                    @Override public void close() throws IOException {
                        try { super.close(); } finally { active.disconnect(); }
                    }
                });
            }
            connection.disconnect();
            return response(status == 401 || status == 403 ? 403 : 503, new ByteArrayInputStream(new byte[0]));
        } catch (IOException e) {
            if (connection != null) connection.disconnect();
            return response(503, new ByteArrayInputStream(new byte[0]));
        }
    }
}
