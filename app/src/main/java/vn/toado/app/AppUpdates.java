package vn.toado.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;
import android.text.format.DateUtils;
import android.text.format.Formatter;
import android.view.View;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class AppUpdates {
    static final int INSTALL_PERMISSION = 34;
    private final Activity activity;
    private final UpdateMonitor monitor;
    private final PositionMap map;
    private final DeviceLocation device;
    private int shownCode;
    private final SharedPreferences.OnSharedPreferenceChangeListener changed;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean busy, manual, resumed;
    private Runnable pending;
    private AlertDialog dialog;
    private GitHubRelease offered;

    AppUpdates(Activity activity, PositionMap map, DeviceLocation device) {
        this.device = device;
        this.activity = activity;
        this.map = map;
        monitor = new UpdateMonitor(activity);
        changed = (prefs, key) -> refreshBadge();
        monitor.prefs.registerOnSharedPreferenceChangeListener(changed);
        monitor.schedule();
    }

    private void refreshBadge() { map.updateBadge(monitor.badge()); }

    void resume() {
        resumed = true;
        refreshBadge();
        if (pending != null) {
            Runnable action = pending;
            pending = null;
            action.run();
        }
        if (UpdateMonitor.OPEN.equals(activity.getIntent().getAction())) {
            activity.getIntent().setAction(null);
            if (offered == null) check(true);
        } else if (!busy && offered == null && (dialog == null || !dialog.isShowing())) {
            checkOnOpen();
        }
    }

    void pause() { resumed = false; }

    void stop() { shownCode = 0; }

    private void checkOnOpen() {
        if (monitor.enabled()) check(false);
        else monitor.announce();
    }

    private void automaticResult(GitHubRelease release) {
        busy = false;
        if (resumed && !activity.isFinishing() && !activity.isDestroyed()
                && release != null && release.code == monitor.prefs.getInt("available", 0)
                && UpdatePolicy.shouldPrompt(!monitor.badge().isEmpty(), release.code, shownCode,
                        device.isTracking() || GpsService.active != null)) {
            offer(release);
        } else {
            monitor.announce();
        }
    }

    private void display(Runnable action) {
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            if (resumed) action.run();
            else pending = action;
        });
    }

    void check(boolean userRequest) {
        if (offered != null) return;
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
                GitHubRelease release = monitor.fetch(userRequest, true);
                activity.runOnUiThread(() -> {
                    if (!manual) {
                        automaticResult(release);
                        return;
                    }
                    display(() -> {
                        busy = false;
                        if (release == null) { check(true); return; }
                        if (release.code > BuildConfig.VERSION_CODE) offer(release);
                        else {
                            monitor.announce();
                            message("Bạn đang dùng bản mới nhất · v" + BuildConfig.VERSION_NAME);
                        }
                    });
                });
            } catch (Exception error) {
                GitHubRelease cached = userRequest ? null : monitor.cachedOffer();
                activity.runOnUiThread(() -> {
                    if (!manual) automaticResult(cached);
                    else display(() -> {
                        busy = false;
                        message("Chưa kiểm tra được bản cập nhật. Hãy thử lại sau.");
                    });
                });
            }
        });
    }

    void settings() {
        long checked = monitor.prefs.getLong("checked", 0);
        String last = checked == 0 ? "Chưa kiểm tra thành công" : "Lần kiểm tra gần nhất · "
                + DateUtils.formatDateTime(activity, checked, DateUtils.FORMAT_SHOW_DATE | DateUtils.FORMAT_SHOW_TIME);
        String info = "Khi mở ứng dụng, bạn sẽ thấy bản mới ngay cả khi tắt thông báo Android. "
                + "Ứng dụng kiểm tra GitHub khi mở, cách nhau ít nhất 5 phút, và chạy nền khoảng 6 giờ một lần. "
                + "APK chỉ tải khi bạn chọn cập nhật."
                + "\n\n" + last + "\nThông báo Android · " + (monitor.allowed() ? "Đã bật" : "Đang tắt");
        new AlertDialog.Builder(activity).setTitle("Thông báo cập nhật")
                .setMessage(info)
                .setPositiveButton(monitor.enabled() ? "Tắt tự động" : "Bật tự động", (d, w) -> {
                    boolean enable = !monitor.enabled();
                    monitor.prefs.edit().putBoolean("automatic", enable).apply();
                    monitor.schedule();
                    checkOnOpen();
                    message(enable ? "Đã bật kiểm tra tự động." : "Bạn vẫn có thể kiểm tra thủ công.");
                })
                .setNeutralButton("Quyền thông báo", (d, w) -> {
                    boolean appAllowed = activity.getSystemService(NotificationManager.class).areNotificationsEnabled();
                    Intent intent = new Intent(appAllowed ? Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS
                            : Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, activity.getPackageName())
                            .putExtra(Settings.EXTRA_CHANNEL_ID, UpdateMonitor.CHANNEL);
                    try { activity.startActivity(intent); }
                    catch (ActivityNotFoundException e) { message("Mở Cài đặt Android → Thông báo → QUANGLN GPS."); }
                })
                .setNegativeButton(R.string.close, null).show();
    }

    private void offer(GitHubRelease release) {
        shownCode = release.code;
        offered = release;
        monitor.acknowledge(release.code);
        View content = activity.getLayoutInflater().inflate(R.layout.update_offer, null);
        TextView summary = content.findViewById(R.id.update_summary);
        summary.setText(activity.getString(R.string.update_summary, BuildConfig.VERSION_NAME,
                release.version, Formatter.formatFileSize(activity, release.size)));
        TextView notes = content.findViewById(R.id.update_notes);
        notes.setText(release.notes);
        if (release.notes.isEmpty()) content.findViewById(R.id.update_scroll).setVisibility(View.GONE);
        dialog = new AlertDialog.Builder(activity).setTitle("Có bản cập nhật mới").setView(content)
                .setOnCancelListener(d -> offered = null).show();
        content.findViewById(R.id.update_later).setOnClickListener(v -> {
            dialog.dismiss();
            offered = null;
            shownCode = 0;
            monitor.later(release.code);
            message("Sẽ nhắc lại trong lần kiểm tra sau 24 giờ nếu đang bật tự động.");
        });
        content.findViewById(R.id.update_skip).setOnClickListener(v -> {
            dialog.dismiss();
            offered = null;
            monitor.skip(release.code);
            message("Đã bỏ qua v" + release.version + ". Bạn vẫn có thể kiểm tra thủ công.");
        });
        content.findViewById(R.id.update_download).setOnClickListener(v -> {
            dialog.dismiss();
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
        });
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
        monitor.prefs.unregisterOnSharedPreferenceChangeListener(changed);
        worker.shutdownNow();
        if (dialog != null) dialog.dismiss();
    }
}
