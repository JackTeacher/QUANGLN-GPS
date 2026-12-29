package vn.toado.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Locale;

public class MainActivity extends Activity {
    private int ink, green, muted, paper, border, surface;
    private boolean night, resetVoice, warnedVoice;
    private SpeedVoice voice;
    private static final int MATCH = ViewGroup.LayoutParams.MATCH_PARENT;
    private SharedPreferences prefs;
    private double latitude, longitude;
    private TextView latValue, lonValue, status, error;
    private Button toggle;
    private RadioButton fixedMode, walkingMode, localScope, systemScope;
    private TextView scopeInfo, simulationResult;
    private String simulationName;
    private Button relocate;
    private boolean local;
    private LinearLayout stepSettings;
    private Button stepLength;
    private boolean walking, awaitingStart;
    private static final int MOTION_PERMISSION = 2;
    private PositionMap positionMap;
    private AppUpdates updates;
    private AlertDialog simulator;
    private DeviceLocation device;
    private boolean tracking, background;
    private TrackFiles tracks;
    private static final int LOCATION_PERMISSION = 3;
    private static final String[] MAP_STYLES = {"system", "liberty", "osm", "satellite", "topo", "bright", "positron", "dark"};
    private int mapIndex;
    private final Runnable onSessionChange = this::showState;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        applyPalette(getResources().getConfiguration());
        voice = new SpeedVoice(this, this::voiceUnavailable);
        prefs = getSharedPreferences("point", MODE_PRIVATE);
        String savedMap = prefs.getString("mapStyle", MAP_STYLES[0]);
        for (int i = 0; i < MAP_STYLES.length; i++) {
            if (MAP_STYLES[i].equals(savedMap)) mapIndex = i;
        }
        if (prefs.contains("tileKey") || prefs.contains("useVietmap")) {
            prefs.edit().remove("tileKey").remove("useVietmap").apply();
        }
        local = prefs.getBoolean(GpsService.LOCAL, true);
        walking = prefs.getBoolean(GpsService.WALK, false);
        awaitingStart = state != null && state.getBoolean("awaitingStart");
        latitude = Double.longBitsToDouble(prefs.getLong("latitude", Double.doubleToLongBits(21.028511)));
        longitude = Double.longBitsToDouble(prefs.getLong("longitude", Double.doubleToLongBits(105.854167)));
        if (GpsService.active != null) {
            walking = GpsService.active.walking();
            local = GpsService.active.localOnly();
            if (!local) {
                latitude = GpsService.active.latitude;
                longitude = GpsService.active.longitude;
            }
        }
        LinearLayout root = column();
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
        }
        setContentView(root);
        positionMap = new PositionMap(this, latitude, longitude, actualMap(), state, this::picked, this::mapAction);
        root.addView(positionMap, MATCH, MATCH);
        device = new DeviceLocation(this, positionMap);
        tracks = new TrackFiles(this,positionMap);
        updates = new AppUpdates(this, positionMap, device);
        createSimulator();
        refreshPoint();
        showState();
        if (state == null && !UpdateMonitor.OPEN.equals(getIntent().getAction())) askNotificationsOnce();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
    }

    private String actualMap() {
        String style = MAP_STYLES[mapIndex];
        // Retain the daytime preference. Image tiles have their own night treatment.
        if (night && !style.equals("satellite") && !style.equals("topo") && !style.equals("osm")) return "dark";
        return mapIndex == 0 ? "liberty" : style;
    }

    private void applyPalette(Configuration config) {
        night = (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        getTheme().applyStyle(night ? R.style.NightTheme : R.style.AppTheme, true);
        ink = night ? 0xffedf8f7 : 0xff162e27;
        green = night ? 0xff72dfc0 : 0xff145446;
        muted = night ? 0xffb1c5c7 : 0xff52685f;
        paper = night ? 0xff0d1b20 : 0xfff6f6ef;
        border = night ? 0xff34474c : 0xffd2dbd1;
        surface = night ? 0xff18292e : 0xffffffff;
        getWindow().getDecorView().setBackgroundColor(night ? paper : 0xfffafcfb);
        getWindow().setStatusBarColor(night ? paper : 0xfffafcfb);
        getWindow().setNavigationBarColor(night ? paper : 0xff162e27);
        View decor = getWindow().getDecorView();
        int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        decor.setSystemUiVisibility(night ? decor.getSystemUiVisibility() & ~light : decor.getSystemUiVisibility() | light);
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        if (night == ((config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES)) return;
        applyPalette(config);
        positionMap.applyTheme(night);
        positionMap.useStyle(actualMap());
        boolean visible = simulator.isShowing();
        simulator.dismiss();
        createSimulator();
        refreshPoint();
        showState();
        if (visible) simulator.show();
    }

    private void voiceUnavailable() {
        if (warnedVoice || isFinishing() || isDestroyed()) return;
        warnedVoice = true;
        android.widget.Toast.makeText(this, "Không phát được giọng Việt. Hãy kiểm tra âm lượng phương tiện và đầu ra âm thanh.",
                android.widget.Toast.LENGTH_LONG).show();
    }

    private void createSimulator() {
        LinearLayout page = column();
        page.setPadding(dp(18), dp(12), dp(18), dp(12));
        LinearLayout readout = row();
        latValue = coordinate(readout, "VĨ ĐỘ");
        lonValue = coordinate(readout, "KINH ĐỘ");
        page.addView(readout);
        Button find = button("Tìm vị trí mô phỏng", false, v -> {
            simulator.dismiss();
            positionMap.searchSimulation();
        });
        find.setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.search_pin, 0, 0, 0);
        find.getCompoundDrawablesRelative()[0].setTint(green);
        add(page, find, 10);
        simulationResult = label("", 14, green, true);
        add(page, simulationResult, 6);
        RadioGroup scopes = new RadioGroup(this);
        scopes.setOrientation(LinearLayout.HORIZONTAL);
        scopes.setBackground(shape(surface, border, 12));
        localScope = scope("Trong app", true);
        systemScope = scope("Hệ thống", false);
        scopes.addView(localScope, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        scopes.addView(systemScope, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        add(page, scopes, 12);
        scopeInfo = label("", 14, muted, false);
        add(page, scopeInfo, 8);
        RadioGroup modes = new RadioGroup(this);
        modes.setOrientation(LinearLayout.HORIZONTAL);
        modes.setBackground(shape(surface, border, 12));
        fixedMode = mode("Cố định", false);
        walkingMode = mode("Theo bước chân", true);
        modes.addView(fixedMode, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 0.85f));
        modes.addView(walkingMode, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.15f));
        add(page, modes, 10);
        stepSettings = row();
        stepSettings.addView(label("Cầm máy gần nằm ngang, đầu máy hướng theo chiều đi.", 14, muted, false), flex());
        stepLength = button("", false, v -> editStepLength());
        stepSettings.addView(stepLength);
        add(page, stepSettings, 8);
        status = label("", 14, green, true);
        add(page, status, 4);
        relocate = button("Đặt lại tại ghim", false, v -> {
            GpsService service = GpsService.active;
            if (service != null && service.localOnly()) service.move(latitude, longitude);
        });
        add(page, relocate, 6);
        toggle = button("", true, v -> toggleSession());
        add(page, toggle, 6);
        error = label("", 15, night ? 0xffffa590 : 0xff9c3829, false);
        error.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(page, error, 6);
        ScrollView scroll = new ScrollView(this);
        scroll.addView(page);
        simulator = new AlertDialog.Builder(this).setTitle("Giả lập GPS").setView(scroll)
                .setNegativeButton("Đóng", null)
                .setNeutralButton("Nhập tọa độ", (d, w) -> editPoint()).create();
    }

    private void mapAction(String action) {
        if (isFinishing() || isDestroyed()) return;
        if (action.startsWith("saveGPX:")) { tracks.pick(action.substring(8)); return; }
        if (action.startsWith("demo:")) {
            if (!device.isTracking()) voice.guide(action.substring(5));
            return;
        }
        if (action.startsWith("guide:")) {
            if (device.isTracking()) voice.guide(action.substring(6));
            return;
        }
        if (action.matches("overspeed:[0-9]{1,3}:[0-9]{1,3}")) {
            String[] values = action.split(":");
            if (device.isTracking()) voice.warn(Integer.parseInt(values[1]), Integer.parseInt(values[2]));
            return;
        }
        switch (action) {
            case "reloadMap": if (!device.isTracking()) positionMap.reload(); break;
            case "openGPX": tracks.pick(null); break;
            case "settings": showSettings(); break;
            case "update": updates.check(true); break;
            case "layers": chooseMap(); break;
            case "coordinates": editPoint(); break;
            case "mock": showState(); simulator.show(); break;
            case "locate":
            case "track":
            case "trackBackground":
                background = action.equals("trackBackground");
                tracking = background || action.equals("track");
                if (GpsService.active != null) {
                    positionMap.locationError("Dừng giả lập GPS trước khi dùng vị trí thật.");
                } else if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION}, LOCATION_PERMISSION);
                } else device.start(tracking, background);
                break;
            case "stop": device.stop(); voice.stop(); break;
            case "silence": voice.stop(); break;
            case "prepareVoice": voice.prepare(); break;
            case "localVoice": voice.preferLocal(true); break;
            case "systemVoice": voice.preferLocal(false); break;
            case "testVoice": warnedVoice = false; voice.warn(58, 50); break;
            case "installVoice":
                resetVoice = true;
                try { startActivity(new Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); }
                catch (ActivityNotFoundException e) { openSettings(Settings.ACTION_ACCESSIBILITY_SETTINGS); }
                break;
            case "chime": if (device.isTracking()) voice.beep(); break;
            case "fines":
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(
                            "https://csgt.bocongan.gov.vn/tra-cuu-phat-nguoi")));
                } catch (ActivityNotFoundException ex) {
                    android.widget.Toast.makeText(this, "Cần trình duyệt để mở trang Cục CSGT.", android.widget.Toast.LENGTH_LONG).show();
                }
                break;
        }
    }

    @Override public void onBackPressed() {
        positionMap.evaluateJavascript("window.exploreBack && window.exploreBack()", handled -> {
            if (!"true".equals(handled) && !isFinishing()) super.onBackPressed();
        });
    }

    private RadioButton scope(String text, boolean inApp) {
        RadioButton option = radio(text);
        option.setOnClickListener(v -> {
            if (GpsService.active != null || local == inApp) return;
            local = inApp;
            prefs.edit().putBoolean(GpsService.LOCAL, local).apply();
            GpsService.lastError = null;
            showState();
        });
        return option;
    }

    private RadioButton radio(String text) {
        RadioButton option = new RadioButton(this);
        option.setId(View.generateViewId());
        option.setText(text);
        option.setTextColor(green);
        option.setTextSize(15);
        option.setMinHeight(dp(48));
        return option;
    }

    private RadioButton mode(String text, boolean enableWalking) {
        RadioButton option = radio(text);
        option.setOnClickListener(v -> {
            if (walking == enableWalking) return;
            if (enableWalking && GpsService.active != null && requestMotionPermission(false)) {
                showState();
                return;
            }
            changeMode(enableWalking);
        });
        return option;
    }

    private void changeMode(boolean enableWalking) {
        GpsService.lastError = null;
        if (GpsService.active == null || GpsService.active.configureWalking(enableWalking)) {
            walking = enableWalking;
            prefs.edit().putBoolean(GpsService.WALK, walking).apply();
        }
        showState();
    }

    private boolean requestMotionPermission(boolean starting) {
        if (!WalkingTracker.needsPermission(this)) return false;
        awaitingStart = starting;
        requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION}, MOTION_PERMISSION);
        return true;
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == LOCATION_PERMISSION) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED)
                device.start(tracking, background);
            else positionMap.locationError("Cần quyền vị trí chính xác. Bạn vẫn có thể chọn điểm trên bản đồ.");
            return;
        }
        if (request != MOTION_PERMISSION) return;
        // When denied, the tracker can still estimate steps with the accelerometer.
        boolean start = awaitingStart;
        awaitingStart = false;
        if (start && GpsService.active == null) startSession();
        else if (!start && GpsService.active != null) changeMode(true);
    }

    private int stepCm() {
        return prefs.getInt(GpsService.STRIDE, GpsService.DEFAULT_STEP_CM);
    }

    private void editStepLength() {
        LinearLayout fields = column();
        fields.setPadding(dp(24), dp(12), dp(24), 0);
        EditText length = input(fields, "Độ dài một bước (cm)", stepCm());
        length.setInputType(InputType.TYPE_CLASS_NUMBER);
        length.setText(Integer.toString(stepCm()));
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("Chỉnh độ dài bước")
                .setView(fields).setNegativeButton("Hủy", null).setPositiveButton("Lưu", null).create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            try {
                int value = Integer.parseInt(length.getText().toString());
                if (value >= 20 && value <= 150) {
                    prefs.edit().putInt(GpsService.STRIDE, value).apply();
                    showState();
                    dialog.dismiss();
                    return;
                }
            } catch (NumberFormatException ignored) { }
            length.setError("Nhập số từ 20 đến 150 cm.");
        });
    }

    private void showSettings() {
        String[] options = {getString(R.string.gps_guide), getString(R.string.check_updates),
                "Thông báo cập nhật", "Cảnh báo tốc độ", getString(R.string.about)};
        new AlertDialog.Builder(this).setTitle(R.string.settings)
                .setItems(options, (dialog, which) -> {
                    switch (which) {
                        case 0: guide(); break;
                        case 1: updates.check(true); break;
                        case 2: updates.settings(); break;
                        case 3: positionMap.evaluateJavascript("window.speedSettings()", null); break;
                        case 4: showAbout(); break;
                    }
                })
                .setNegativeButton(R.string.close, null).show();
    }

    private void showAbout() {
        ScrollView scroll = new ScrollView(this);
        LinearLayout content = column();
        content.setPadding(dp(24), dp(20), dp(24), dp(8));
        scroll.addView(content);

        LinearLayout identity = row();
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.target_icon);
        identity.addView(icon, dp(48), dp(48));
        LinearLayout details = column();
        details.setPadding(dp(12), 0, 0, 0);
        details.addView(label(getString(R.string.app_name), 19, green, true));
        details.addView(label(getString(R.string.about_version, BuildConfig.VERSION_NAME), 14, muted, false));
        identity.addView(details, flex());
        content.addView(identity);
        add(content, label(getString(R.string.about_description), 15, ink, false), 18);
        add(content, label(getString(R.string.author_label), 14, muted, false), 18);
        add(content, label(getString(R.string.author_name), 19, green, true), 2);

        add(content, label("Dữ liệu đường đi, địa điểm, cao ốc và giao thông Việt Nam © OpenStreetMap contributors · ODbL 1.0\nGeofabrik Việt Nam, 25/12/2026\nwww.openstreetmap.org/copyright", 13, muted, false), 16);
        add(content, label("Giọng Việt có sẵn · Piper vi_VN-vais1000-medium\nDữ liệu tiếng nói VAIS-1000 · CC BY 4.0\ncreativecommons.org/licenses/by/4.0/", 13, muted, false), 12);
        new AlertDialog.Builder(this).setTitle(R.string.about)
                .setView(scroll).setPositiveButton(R.string.close, null).show();
    }

    private void guide() {
        new AlertDialog.Builder(this).setTitle(R.string.gps_guide)
                .setMessage("Trong app\nChọn ghim, mở Giả lập GPS, chọn Trong app rồi nhấn Bắt đầu mô phỏng. Chọn điểm đến khác để tính đường từ vị trí mô phỏng.\n\n"
                        + "Hệ thống\nĐể phát GPS cho ứng dụng khác, mở Tùy chọn nhà phát triển → Chọn ứng dụng vị trí mô phỏng → QUANGLN GPS. Bật Vị trí trên máy rồi nhấn Bắt đầu phát.\n\n"
                        + "Cả hai chế độ đều không cần bật Buộc thực hiện các phép đo GNSS đầy đủ.")
                .setPositiveButton("Mở tùy chọn", (dialog, which) -> openSettings(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS))
                .setNegativeButton(R.string.close, null).show();
    }

    private void chooseMap() {
        new AlertDialog.Builder(this).setTitle(R.string.map_title)
                .setSingleChoiceItems(R.array.map_options, mapIndex, (dialog, index) -> {
                    if (mapIndex != index) {
                        mapIndex = index;
                        String style = MAP_STYLES[index];
                        prefs.edit().putString("mapStyle", style).apply();
                        positionMap.useStyle(actualMap());
                    }
                    dialog.dismiss();
                })
                .setNegativeButton(R.string.close, null).show();
    }

    private void openSettings(String action) {
        try {
            startActivity(new Intent(action));
        } catch (ActivityNotFoundException e) {
            startActivity(new Intent(Settings.ACTION_SETTINGS));
        }
    }

    private void toggleSession() {
        if (GpsService.active != null) {
            GpsService.active.finishSession(null);
            return;
        }
        if (local) {
            if (!walking || !requestMotionPermission(true)) startSession();
            return;
        }
        if (!GpsService.selected(this)) {
            guide();
            return;
        }
        LocationManager manager = getSystemService(LocationManager.class);
        boolean enabled = Build.VERSION.SDK_INT >= 28 ? manager.isLocationEnabled()
                : Settings.Secure.getInt(getContentResolver(), Settings.Secure.LOCATION_MODE, 0) != 0;
        if (!enabled) {
            new AlertDialog.Builder(this).setTitle("Bật vị trí của điện thoại")
                    .setMessage("Bật Vị trí trong cài đặt rồi quay lại để bắt đầu phát GPS.")
                    .setPositiveButton("Mở cài đặt", (d, w) -> openSettings(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                    .setNegativeButton("Đóng", null).show();
            return;
        }
        if (walking && requestMotionPermission(true)) return;
        startSession();
    }

    private void startSession() {
        toggle.setEnabled(false);
        localScope.setEnabled(false);
        systemScope.setEnabled(false);
        fixedMode.setEnabled(false);
        walkingMode.setEnabled(false);
        try {
            startForegroundService(new Intent(this, GpsService.class)
                    .putExtra(GpsService.LOCAL, local)
                    .putExtra(GpsService.WALK, walking)
                    .putExtra(GpsService.LAT, latitude).putExtra(GpsService.LON, longitude));
        } catch (RuntimeException e) {
            GpsService.lastError = "Android chưa thể mở phiên GPS. Hãy thử lại khi ứng dụng đang hiển thị.";
            showState();
            return;
        }
        askNotificationsOnce();
    }

    private void askNotificationsOnce() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED && !prefs.getBoolean("askedNotifications", false)) {
            prefs.edit().putBoolean("askedNotifications", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    private void showState() {
        GpsService service = GpsService.active;
        boolean active = service != null;
        if (active) { device.stop(); voice.stop(); }
        positionMap.mockState(service);
        if (active) {
            walking = service.walking();
            local = service.localOnly();
            if (!local && (latitude != service.latitude || longitude != service.longitude)) {
                latitude = service.latitude;
                longitude = service.longitude;
                positionMap.trackPoint(latitude, longitude);
                refreshPoint();
            }
        }
        (local ? localScope : systemScope).setChecked(true);
        localScope.setEnabled(!active);
        systemScope.setEnabled(!active);
        scopeInfo.setText(local ? (active
                ? "Chỉ trong QUANGLN GPS. Chọn điểm đến khác để tính đường từ vị trí mô phỏng."
                : "Dùng ghim làm vị trí của bạn trong QUANGLN GPS. Không cần tùy chọn nhà phát triển.")
                : "Phát GPS cho ứng dụng khác. Android yêu cầu chọn QUANGLN GPS làm ứng dụng vị trí mô phỏng.");
        relocate.setVisibility(local && active ? View.VISIBLE : View.GONE);
        refreshPoint();
        (walking ? walkingMode : fixedMode).setChecked(true);
        fixedMode.setEnabled(true);
        walkingMode.setEnabled(true);
        stepSettings.setVisibility(walking ? View.VISIBLE : View.GONE);
        stepLength.setText(getString(R.string.step_length, stepCm()));
        status.setText(!active ? "Sẵn sàng" : walking ? service.walkingStatus()
                : local ? "Đang mô phỏng cố định" : "Đang phát GPS cố định");
        toggle.setEnabled(true);
        toggle.setText(local ? (active ? "Dừng mô phỏng" : "Bắt đầu mô phỏng")
                : (active ? "Dừng phát" : "Bắt đầu phát"));
        error.setText(GpsService.lastError);
        error.setVisibility(GpsService.lastError == null ? View.GONE : View.VISIBLE);
    }

    private void picked(double lat, double lon, String name) {
        setPoint(lat, lon);
        if (name == null || name.isEmpty() || isFinishing() || isDestroyed()) return;
        simulationName = name;
        if (GpsService.active != null && GpsService.active.localOnly()) GpsService.active.move(lat, lon);
        showState();
        simulator.show();
    }

    private void setPoint(double lat, double lon) {
        simulationName = null;
        latitude = lat;
        longitude = lon;
        prefs.edit().putLong("latitude", Double.doubleToRawLongBits(lat))
                .putLong("longitude", Double.doubleToRawLongBits(lon)).apply();
        if (GpsService.active != null && !GpsService.active.localOnly()) GpsService.active.move(lat, lon);
        refreshPoint();
    }

    private static String degrees(double n) { return String.format(Locale.US, "%.6f", n); }

    private void refreshPoint() {
        GpsService service = GpsService.active;
        boolean simulated = service != null && service.localOnly();
        boolean matches = (!simulated || (service.latitude == latitude && service.longitude == longitude));
        simulationResult.setText(simulationName);
        simulationResult.setVisibility(matches && simulationName != null ? View.VISIBLE : View.GONE);
        latValue.setText(degrees(simulated ? service.latitude : latitude));
        lonValue.setText(degrees(simulated ? service.longitude : longitude));
    }

    private void editPoint() {
        LinearLayout fields = column();
        fields.setPadding(dp(24), dp(12), dp(24), 0);
        EditText lat = input(fields, "Vĩ độ (−90 đến 90)", latitude);
        EditText lon = input(fields, "Kinh độ (−180 đến 180)", longitude);
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("Nhập tọa độ")
                .setView(fields).setNegativeButton("Hủy", null).setPositiveButton("Áp dụng", null).create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            Double newLat = parse(lat, 90);
            Double newLon = parse(lon, 180);
            if (newLat != null && newLon != null) {
                setPoint(newLat, newLon);
                positionMap.centerOn(newLat, newLon);
                dialog.dismiss();
            }
        });
    }

    private EditText input(LinearLayout parent, String caption, double value) {
        TextView name = label(caption, 14, muted, true);
        parent.addView(name);
        EditText field = new EditText(this);
        field.setId(View.generateViewId());
        name.setLabelFor(field.getId());
        field.setSingleLine();
        field.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED);
        field.setKeyListener(android.text.method.DigitsKeyListener.getInstance("0123456789-.,"));
        field.setRawInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED);
        field.setText(degrees(value));
        field.setSelectAllOnFocus(true);
        parent.addView(field);
        return field;
    }

    private Double parse(EditText field, int limit) {
        try {
            double value = Double.parseDouble(field.getText().toString().trim().replace(',', '.'));
            if (Math.abs(value) <= limit) return value;
        } catch (NumberFormatException ignored) { }
        field.setError("Nhập một số từ −" + limit + " đến " + limit);
        return null;
    }

    @Override protected void onStart() {
        super.onStart();
        GpsService.stateChanged = onSessionChange;
        if (GpsService.active == null) {
            // A walking session may have been stopped from the notification.
            double lat = Double.longBitsToDouble(prefs.getLong("latitude", Double.doubleToLongBits(latitude)));
            double lon = Double.longBitsToDouble(prefs.getLong("longitude", Double.doubleToLongBits(longitude)));
            if (lat != latitude || lon != longitude) {
                latitude = lat;
                longitude = lon;
                positionMap.centerOn(lat, lon);
                refreshPoint();
            }
        }
        showState();
    }

    @Override protected void onPause() {
        updates.pause();
        if (!device.inBackground()) positionMap.onPause();
        prefs.edit().putLong("latitude", Double.doubleToRawLongBits(latitude))
                .putLong("longitude", Double.doubleToRawLongBits(longitude)).apply();
        super.onPause();
    }

    @Override protected void onStop() {
        updates.stop();
        if (GpsService.stateChanged == onSessionChange) GpsService.stateChanged = null;
        if (!device.inBackground()) {
            voice.stop();
            if (device.stop()) positionMap.locationError("Đã dừng định vị khi rời ứng dụng.");
        }
        super.onStop();
    }

    @Override protected void onResume() {
        super.onResume();
        if (resetVoice) {
            boolean builtIn = voice.prefersLocal();
            voice.close();
            voice = new SpeedVoice(this, this::voiceUnavailable);
            voice.preferLocal(builtIn);
            resetVoice = warnedVoice = false;
        }
        positionMap.onResume();
        updates.resume();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        tracks.result(request, result, data);
        if (request == AppUpdates.INSTALL_PERMISSION) updates.permissionResult();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putBoolean("awaitingStart", awaitingStart);
        positionMap.saveCamera(state);
    }

    @Override protected void onDestroy() {
        tracks.close();
        updates.close();
        device.stop();
        voice.close();
        simulator.dismiss();
        ((ViewGroup) positionMap.getParent()).removeView(positionMap);
        positionMap.removeJavascriptInterface("PointPicker");
        positionMap.destroy();
        super.onDestroy();
    }

    private TextView coordinate(LinearLayout parent, String caption) {
        LinearLayout block = column();
        TextView name = label(caption, 11, muted, true);
        name.setLetterSpacing(0.12f);
        block.addView(name);
        TextView value = label("", 15, ink, false);
        value.setTypeface(Typeface.MONOSPACE);
        block.addView(value);
        parent.addView(block, flex());
        return value;
    }

    private LinearLayout column() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        return layout;
    }

    private LinearLayout row() {
        LinearLayout layout = new LinearLayout(this);
        layout.setGravity(Gravity.CENTER_VERTICAL);
        return layout;
    }

    private LinearLayout.LayoutParams flex() {
        return new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
    }

    private TextView label(String s, int size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return t;
    }

    private void add(LinearLayout group, View child, int topMargin) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(MATCH, ViewGroup.LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(topMargin);
        group.addView(child, params);
    }

    private GradientDrawable shape(int color, int border, int radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(dp(radius));
        shape.setStroke(dp(1), border);
        return shape;
    }

    private Button button(String text, boolean primary, View.OnClickListener click) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextSize(15);
        b.setAllCaps(false);
        b.setTextColor(primary ? surface : green);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22648270),
                shape(primary ? green : paper, primary ? green : border, 12), null));
        b.setStateListAnimator(null);
        b.setMinHeight(dp(48));
        b.setPadding(dp(16), dp(8), dp(16), dp(8));
        b.setOnClickListener(click);
        return b;
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
}
