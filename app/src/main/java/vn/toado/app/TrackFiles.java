package vn.toado.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Storage Access Framework: only the document explicitly chosen by the user.
final class TrackFiles {
    private static final int OPEN = 782, SAVE = 783;
    private static final int LIMIT = 4 * 1024 * 1024;
    private final Activity activity;
    private final PositionMap map;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private String pending;

    TrackFiles(Activity activity, PositionMap map) {
        this.activity = activity;
        this.map = map;
    }

    void pick(String data) {
        if (data != null && (data.length() > LIMIT || !data.startsWith("<?xml"))) {
            toast("Vệt GPX quá lớn hoặc không hợp lệ.");
            return;
        }
        pending = data;
        Intent intent = data == null ? new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                : new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/gpx+xml")
                .putExtra(Intent.EXTRA_TITLE,"QUANGLN-GPS-" + System.currentTimeMillis() + ".gpx");
        try {
            activity.startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE), data == null ? OPEN : SAVE);
        } catch (android.content.ActivityNotFoundException error) {
            pending = null;
            toast("Chưa có trình chọn tệp.");
        }
    }

    void result(int code, int result, Intent data) {
        if (code != OPEN && code != SAVE) return;
        String text = pending;
        pending = null;
        if (result != Activity.RESULT_OK || data == null) return;
        Uri uri = data.getData();
        if (uri == null || !"content".equals(uri.getScheme())) return;
        worker.execute(() -> {
            try {
                if (code == SAVE) {
                    if (text == null) throw new IOException();
                    try (OutputStream out = activity.getContentResolver().openOutputStream(uri,"wt")) {
                        if (out == null) throw new IOException();
                        out.write(text.getBytes(StandardCharsets.UTF_8));
                    }
                    toast("Đã xuất GPX.");
                } else {
                    try (InputStream in = activity.getContentResolver().openInputStream(uri)) {
                        if (in == null) throw new IOException();
                        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                        byte[] chunk = new byte[8192];
                        for (int n; (n = in.read(chunk)) != -1;) {
                            if (bytes.size()+n > LIMIT) throw new IOException();
                            bytes.write(chunk,0,n);
                        }
                        String quoted = JSONObject.quote(bytes.toString("UTF-8"));
                        map.post(() -> {
                            if (map.isAttachedToWindow()) map.evaluateJavascript("window.openGPX("+quoted+")",null);
                        });
                    }
                }
            } catch (IOException | RuntimeException error) {
                toast("Không đọc hoặc ghi được tệp. Chọn GPX tối đa 4 MB.");
            }
        });
    }

    private void toast(String message) {
        activity.runOnUiThread(() -> Toast.makeText(activity,message,Toast.LENGTH_LONG).show());
    }

    void close() { worker.shutdownNow(); }
}
