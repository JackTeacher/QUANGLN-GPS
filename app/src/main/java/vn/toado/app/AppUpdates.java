package vn.toado.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class AppUpdates {
    static final int INSTALL_PERMISSION = 34;
    private static final long CHECK_INTERVAL = 6 * 60 * 60 * 1000L;
    private final Activity activity;
    private final SharedPreferences prefs;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean busy, manual, resumed;
    private Runnable pending;
    private AlertDialog dialog;
    private GitHubRelease offered;

    AppUpdates(Activity activity) {
        this.activity = activity;
        prefs = activity.getSharedPreferences("updates", Activity.MODE_PRIVATE);
    }

    void resume() {
        resumed = true;
        if (pending != null) {
            Runnable action = pending;
            pending = null;
            action.run();
        } else if (!busy && offered == null) {
            long age = System.currentTimeMillis() - prefs.getLong("checked", 0);
            if (age < 0 || age >= CHECK_INTERVAL) check(false);
        }
    }

    void pause() { resumed = false; }

    private void display(Runnable action) {
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            if (resumed) action.run();
            else pending = action;
        });
    }

    void check(boolean userRequest) {
        if (busy) {
            if (userRequest) {
                manual = true;
                message("Đang xử lý cập nhật…");
            }
            return;
        }
        manual = userRequest;
        busy = true;
        if (manual) message("Đang kiểm tra GitHub…");
        worker.execute(() -> {
            try {
                GitHubRelease release = GitHubRelease.latest();
                display(() -> {
                    busy = false;
                    prefs.edit().putLong("checked", System.currentTimeMillis()).apply();
                    if (release.code > BuildConfig.VERSION_CODE) offer(release);
                    else if (manual) message("Bạn đang dùng bản mới nhất · v" + BuildConfig.VERSION_NAME);
                });
            } catch (Exception error) {
                display(() -> {
                    busy = false;
                    if (manual) message("Chưa kiểm tra được bản cập nhật. Hãy thử lại sau.");
                });
            }
        });
    }

    private void offer(GitHubRelease release) {
        offered = release;
        dialog = new AlertDialog.Builder(activity)
                .setTitle("QUANGLN GPS v" + release.version)
                .setMessage("Đã có phiên bản mới trên GitHub. Tải xuống và mở trình cài đặt Android?")
                .setNegativeButton("Để sau", (d, w) -> offered = null)
                .setOnCancelListener(d -> offered = null)
                .setPositiveButton("Cập nhật", (d, w) -> {
                    if (activity.getPackageManager().canRequestPackageInstalls()) {
                        download();
                        return;
                    }
                    message("Bật Cho phép từ nguồn này rồi quay lại để cập nhật.");
                    try {
                        activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + activity.getPackageName())), INSTALL_PERMISSION);
                    } catch (ActivityNotFoundException e) {
                        offered = null;
                        message("Hãy cho phép QUANGLN GPS cài ứng dụng trong Cài đặt Android.");
                    }
                }).show();
    }

    void permissionResult() {
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            offered = null;
            message("Cần quyền cài ứng dụng để cập nhật.");
        } else if (offered != null) {
            download();
        } else {
            check(true);
        }
    }

    private void download() {
        busy = true;
        GitHubRelease release = offered;
        offered = null;
        dialog = new AlertDialog.Builder(activity).setTitle("Đang cập nhật")
                .setMessage("Đang tải và kiểm tra APK v" + release.version + "…")
                .setCancelable(false).show();
        worker.execute(() -> {
            try {
                File apk = release.download(activity.getApplicationContext());
                display(() -> {
                    busy = false;
                    dialog.dismiss();
                    if (GpsService.active == null) install(apk);
                    else {
                        dialog = new AlertDialog.Builder(activity).setTitle("GPS đang phát")
                                .setMessage("Dừng phiên GPS để cài bản cập nhật?")
                                .setNegativeButton("Để sau", null)
                                .setPositiveButton("Dừng và cài", (d, w) -> {
                                    if (GpsService.active != null) GpsService.active.finishSession(null);
                                    install(apk);
                                }).show();
                    }
                });
            } catch (Exception error) {
                display(() -> {
                    busy = false;
                    dialog.dismiss();
                    message("Tải hoặc xác minh APK thất bại. Hãy thử lại trong Thiết lập.");
                });
            }
        });
    }

    private void install(File apk) {
        Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".updates", apk);
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        } catch (ActivityNotFoundException | SecurityException e) {
            message("Android chưa mở được trình cài đặt. Hãy kiểm tra quyền cài ứng dụng.");
        }
    }

    private void message(String text) {
        Toast.makeText(activity, text, Toast.LENGTH_LONG).show();
    }

    void close() {
        worker.shutdownNow();
        if (dialog != null) dialog.dismiss();
    }
}
