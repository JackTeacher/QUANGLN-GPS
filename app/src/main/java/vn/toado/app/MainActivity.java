package vn.toado.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Locale;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.FutureTask;

public class MainActivity extends Activity {
    private static final int INK = 0xff162e27, GREEN = 0xff145446, MUTED = 0xff52685f;
    private static final int PAPER = 0xfff6f6ef, BORDER = 0xffd2dbd1, WHITE = 0xffffffff;
    private static final int MATCH = ViewGroup.LayoutParams.MATCH_PARENT;
    private SharedPreferences prefs;
    private double latitude, longitude;
    private TextView latValue, lonValue, status, error;
    private Button toggle;
    private RadioButton fixedMode, walkingMode;
    private LinearLayout stepSettings;
    private Button stepLength;
    private boolean walking, awaitingStart;
    private static final int MOTION_PERMISSION = 2;
    private PositionMap positionMap;
    private AppUpdates updates;
    private Button sourceButton;
    private static final String[] MAP_STYLES = {"liberty", "osm", "satellite", "topo", "bright", "positron", "dark"};
    private int mapIndex;
    private final ExecutorService searchWorker = Executors.newSingleThreadExecutor();
    private AlertDialog searchDialog;
    private FutureTask<List<PlaceSearch>> pendingSearch;
    private final Runnable onSessionChange = this::showState;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        updates = new AppUpdates(this);
        prefs = getSharedPreferences("point", MODE_PRIVATE);
        String savedMap = prefs.getString("mapStyle", MAP_STYLES[0]);
        for (int i = 0; i < MAP_STYLES.length; i++) {
            if (MAP_STYLES[i].equals(savedMap)) mapIndex = i;
        }
        if (prefs.contains("tileKey") || prefs.contains("useVietmap")) {
            prefs.edit().remove("tileKey").remove("useVietmap").apply();
        }
        walking = prefs.getBoolean(GpsService.WALK, false);
        awaitingStart = state != null && state.getBoolean("awaitingStart");
        latitude = Double.longBitsToDouble(prefs.getLong("latitude", Double.doubleToLongBits(21.028511)));
        longitude = Double.longBitsToDouble(prefs.getLong("longitude", Double.doubleToLongBits(105.854167)));
        if (GpsService.active != null) {
            walking = GpsService.active.walking();
            latitude = GpsService.active.latitude;
            longitude = GpsService.active.longitude;
        }
        LinearLayout root = column();
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(PAPER);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
        }
        setContentView(root);
        root.addView(scroll, new LinearLayout.LayoutParams(MATCH, 0, 1));
        LinearLayout page = column();
        page.setPadding(dp(16), dp(10), dp(16), dp(12));
        scroll.addView(page);

        LinearLayout header = row();
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.target_icon);
        header.addView(icon, dp(36), dp(36));
        TextView title = label(getString(R.string.app_name), 22, INK, true);
        title.setMaxLines(1);
        title.setAutoSizeTextTypeUniformWithConfiguration(14, 22, 1, TypedValue.COMPLEX_UNIT_SP);
        title.setPadding(dp(10), 0, 0, 0);
        header.addView(title, flex());
        Button setup = button(getString(R.string.settings), false, v -> showSettings());
        header.addView(setup);
        page.addView(header);

        RadioGroup modes = new RadioGroup(this);
        modes.setOrientation(LinearLayout.HORIZONTAL);
        modes.setBackground(shape(WHITE, BORDER, 12));
        fixedMode = mode("Cố định", false);
        walkingMode = mode("Theo bước chân", true);
        modes.addView(fixedMode, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 0.85f));
        modes.addView(walkingMode, new RadioGroup.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.15f));
        add(page, modes, 10);
        stepSettings = row();
        stepSettings.addView(label("Cầm máy gần nằm ngang, đầu máy hướng theo chiều đi.", 14, MUTED, false), flex());
        stepLength = button("", false, v -> editStepLength());
        stepSettings.addView(stepLength);
        add(page, stepSettings, 8);
        Button search = button("Tìm vị trí", false, v -> openSearch());
        search.setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.search_icon, 0, 0, 0);
        search.setCompoundDrawablePadding(dp(10));
        search.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        add(page, search, 10);
        LinearLayout card = column();
        card.setBackground(shape(WHITE, BORDER, 18));
        card.setClipToOutline(true);
        add(page, card, 8);
        positionMap = new PositionMap(this, latitude, longitude, MAP_STYLES[mapIndex], state, this::setPoint);
        int mapHeight = Math.max(218, Math.min(420, getResources().getConfiguration().screenHeightDp - 400));
        card.addView(positionMap, MATCH, dp(mapHeight));
        LinearLayout readout = row();
        readout.setPadding(dp(12), dp(8), dp(12), dp(8));
        latValue = coordinate(readout, "VĨ ĐỘ");
        lonValue = coordinate(readout, "KINH ĐỘ");
        card.addView(readout);
        LinearLayout tools = row();
        sourceButton = button("", false, v -> chooseMap());
        sourceButton.setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.layers_icon, 0, 0, 0);
        sourceButton.setCompoundDrawablePadding(dp(5));
        sourceButton.setPadding(dp(10), dp(8), dp(10), dp(8));
        showSource();
        tools.addView(sourceButton, flex());
        LinearLayout.LayoutParams inputParams = flex();
        inputParams.leftMargin = dp(8);
        tools.addView(button("Nhập tọa độ", false, v -> editPoint()), inputParams);
        add(page, tools, 10);

        LinearLayout footer = column();
        footer.setPadding(dp(16), dp(6), dp(16), dp(10));
        root.addView(footer);
        status = label("", 14, GREEN, true);
        add(footer, status, 0);
        toggle = button("", true, v -> toggleSession());
        add(footer, toggle, 6);
        error = label("", 15, 0xff9c3829, false);
        error.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        add(footer, error, 6);
        refreshPoint();
        showState();
    }

    private RadioButton mode(String text, boolean enableWalking) {
        RadioButton option = new RadioButton(this);
        option.setId(View.generateViewId());
        option.setText(text);
        option.setTextColor(GREEN);
        option.setTextSize(15);
        option.setMinHeight(dp(48));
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
                getString(R.string.about)};
        new AlertDialog.Builder(this).setTitle(R.string.settings)
                .setItems(options, (dialog, which) -> {
                    switch (which) {
                        case 0: guide(); break;
                        case 1: updates.check(true); break;
                        case 2: showAbout(); break;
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
        details.addView(label(getString(R.string.app_name), 19, GREEN, true));
        details.addView(label(getString(R.string.about_version, BuildConfig.VERSION_NAME), 14, MUTED, false));
        identity.addView(details, flex());
        content.addView(identity);
        add(content, label(getString(R.string.about_description), 15, INK, false), 18);
        add(content, label(getString(R.string.author_label), 14, MUTED, false), 18);
        add(content, label(getString(R.string.author_name), 19, GREEN, true), 2);

        new AlertDialog.Builder(this).setTitle(R.string.about)
                .setView(scroll).setPositiveButton(R.string.close, null).show();
    }

    private void guide() {
        new AlertDialog.Builder(this).setTitle(R.string.gps_guide)
                .setMessage("1. Trong phần Giới thiệu điện thoại, chạm 7 lần vào Số bản dựng để bật Tùy chọn nhà phát triển.\n\n"
                        + "2. Trong Tùy chọn nhà phát triển, mở Chọn ứng dụng vị trí giả và chọn "
                        + getString(R.string.app_name) + ".\n\n"
                        + "3. Bật Vị trí của điện thoại, quay lại đây và nhấn Bắt đầu phát.")
                .setPositiveButton("Mở tùy chọn", (dialog, which) -> openSettings(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS))
                .setNegativeButton(R.string.close, null).show();
    }

    private void showSource() {
        String name = getResources().getStringArray(R.array.map_names)[mapIndex];
        sourceButton.setText(name);
        sourceButton.setContentDescription(getString(R.string.map_button, name));
    }

    private void chooseMap() {
        new AlertDialog.Builder(this).setTitle(R.string.map_title)
                .setSingleChoiceItems(R.array.map_options, mapIndex, (dialog, index) -> {
                    if (mapIndex != index) {
                        mapIndex = index;
                        String style = MAP_STYLES[index];
                        prefs.edit().putString("mapStyle", style).apply();
                        positionMap.useStyle(style);
                        showSource();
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
        fixedMode.setEnabled(false);
        walkingMode.setEnabled(false);
        try {
            startForegroundService(new Intent(this, GpsService.class)
                    .putExtra(GpsService.WALK, walking)
                    .putExtra(GpsService.LAT, latitude).putExtra(GpsService.LON, longitude));
        } catch (RuntimeException e) {
            GpsService.lastError = "Android chưa thể mở phiên GPS. Hãy thử lại khi ứng dụng đang hiển thị.";
            showState();
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED && !prefs.getBoolean("askedNotifications", false)) {
            prefs.edit().putBoolean("askedNotifications", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    private void showState() {
        GpsService service = GpsService.active;
        boolean active = service != null;
        if (active) {
            walking = service.walking();
            if (latitude != service.latitude || longitude != service.longitude) {
                latitude = service.latitude;
                longitude = service.longitude;
                positionMap.trackPoint(latitude, longitude);
                refreshPoint();
            }
        }
        (walking ? walkingMode : fixedMode).setChecked(true);
        fixedMode.setEnabled(true);
        walkingMode.setEnabled(true);
        stepSettings.setVisibility(walking ? View.VISIBLE : View.GONE);
        stepLength.setText(getString(R.string.step_length, stepCm()));
        status.setText(!active ? "○   Chưa phát GPS" : walking ? service.walkingStatus() : "●   Đang phát GPS cố định");
        toggle.setEnabled(true);
        toggle.setText(active ? "Dừng phát" : "Bắt đầu phát");
        error.setText(GpsService.lastError);
        error.setVisibility(GpsService.lastError == null ? View.GONE : View.VISIBLE);
    }

    private void setPoint(double lat, double lon) {
        latitude = lat;
        longitude = lon;
        if (GpsService.active != null) GpsService.active.move(lat, lon);
        refreshPoint();
    }

    private void openSearch() {
        LinearLayout fields = column();
        fields.setPadding(dp(20), dp(8), dp(20), 0);
        EditText query = new EditText(this);
        query.setHint("Tên địa điểm hoặc địa chỉ");
        query.setSingleLine(true);
        query.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        fields.addView(query);
        TextView feedback = label("", 14, MUTED, false);
        feedback.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        fields.addView(feedback);
        LinearLayout results = column();
        ScrollView list = new ScrollView(this);
        list.addView(results);
        fields.addView(list, new LinearLayout.LayoutParams(MATCH, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        add(fields, label("Photon · © OpenStreetMap contributors", 12, MUTED, false), 8);

        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("Tìm vị trí").setView(fields)
                .setNegativeButton("Đóng", null).setPositiveButton("Tìm", null).create();
        searchDialog = dialog;
        dialog.setOnDismissListener(d -> {
            cancelSearch();
            searchDialog = null;
        });
        query.requestFocus();
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE
                | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        dialog.show();
        Button submit = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        submit.setEnabled(false);
        query.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) { }
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) { }
            @Override public void afterTextChanged(Editable text) {
                cancelSearch();
                results.removeAllViews();
                feedback.setText("");
                submit.setEnabled(!text.toString().trim().isEmpty());
            }
        });
        query.setOnEditorActionListener((v, action, event) -> {
            if (action != EditorInfo.IME_ACTION_SEARCH && (event == null
                    || event.getKeyCode() != KeyEvent.KEYCODE_ENTER || event.getAction() != KeyEvent.ACTION_DOWN))
                return false;
            if (submit.isEnabled()) submit.performClick();
            return true;
        });
        submit.setOnClickListener(v -> {
            String text = query.getText().toString().trim();
            submit.setEnabled(false);
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(query.getWindowToken(), 0);
            feedback.setText(R.string.searching);
            results.removeAllViews();
            list.scrollTo(0, 0);
            pendingSearch = new FutureTask<List<PlaceSearch>>(() -> PlaceSearch.find(text)) {
                @Override protected void done() {
                    runOnUiThread(() -> {
                        if (pendingSearch != this || isCancelled() || !dialog.isShowing()) return;
                        pendingSearch = null;
                        submit.setEnabled(true);
                        try {
                            List<PlaceSearch> matches = get();
                            feedback.setText(matches.isEmpty() ? R.string.search_empty : R.string.search_select);
                            for (PlaceSearch place : matches) addSearchResult(results, place, dialog);
                        } catch (ExecutionException | InterruptedException e) {
                            feedback.setText(R.string.search_failed);
                        }
                    });
                }
            };
            searchWorker.execute(pendingSearch);
        });
    }

    private void addSearchResult(LinearLayout results, PlaceSearch place, AlertDialog dialog) {
        LinearLayout item = column();
        item.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22648270),
                shape(WHITE, BORDER, 10), null));
        item.setPadding(dp(12), dp(10), dp(12), dp(10));
        item.setMinimumHeight(dp(48));
        item.setFocusable(true);
        item.addView(label(place.name, 16, GREEN, true));
        if (!place.address.isEmpty()) add(item, label(place.address, 14, MUTED, false), 2);
        item.setOnClickListener(v -> {
            setPoint(place.latitude, place.longitude);
            positionMap.centerOn(place.latitude, place.longitude, true);
            dialog.dismiss();
        });
        add(results, item, 8);
    }

    private void cancelSearch() {
        if (pendingSearch != null) pendingSearch.cancel(true);
        pendingSearch = null;
    }

    private static String degrees(double n) { return String.format(Locale.US, "%.6f", n); }

    private void refreshPoint() {
        latValue.setText(degrees(latitude));
        lonValue.setText(degrees(longitude));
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
        TextView name = label(caption, 14, MUTED, true);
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
        positionMap.onPause();
        prefs.edit().putLong("latitude", Double.doubleToRawLongBits(latitude))
                .putLong("longitude", Double.doubleToRawLongBits(longitude)).apply();
        super.onPause();
    }

    @Override protected void onStop() {
        if (GpsService.stateChanged == onSessionChange) GpsService.stateChanged = null;
        super.onStop();
    }

    @Override protected void onResume() {
        super.onResume();
        positionMap.onResume();
        updates.resume();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == AppUpdates.INSTALL_PERMISSION) updates.permissionResult();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putBoolean("awaitingStart", awaitingStart);
        positionMap.saveCamera(state);
    }

    @Override protected void onDestroy() {
        updates.close();
        if (searchDialog != null) searchDialog.dismiss();
        searchWorker.shutdownNow();
        ((ViewGroup) positionMap.getParent()).removeView(positionMap);
        positionMap.removeJavascriptInterface("PointPicker");
        positionMap.destroy();
        super.onDestroy();
    }

    private TextView coordinate(LinearLayout parent, String caption) {
        LinearLayout block = column();
        TextView name = label(caption, 11, MUTED, true);
        name.setLetterSpacing(0.12f);
        block.addView(name);
        TextView value = label("", 19, INK, false);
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
        b.setTextColor(primary ? WHITE : GREEN);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22648270),
                shape(primary ? GREEN : PAPER, primary ? GREEN : BORDER, 12), null));
        b.setStateListAnimator(null);
        b.setMinHeight(dp(48));
        b.setPadding(dp(16), dp(8), dp(16), dp(8));
        b.setOnClickListener(click);
        return b;
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
}
