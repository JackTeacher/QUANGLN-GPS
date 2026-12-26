package vn.toado.app;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class GitHubRelease {
    private static final String REPOSITORY = "JackTeacher/QUANGLN-GPS";
    private static final String LATEST = "https://api.github.com/repos/" + REPOSITORY + "/releases/latest";
    private static final Pattern APK = Pattern.compile("QUANGLN-GPS-([0-9]+[.][0-9]+[.][0-9]+)-([0-9]+)[.]apk");
    final String version;
    final int code;
    private final String url, digest;
    final long size;
    final String notes;
    final String metadata;

    private GitHubRelease(JSONObject asset, Matcher name, String body, String metadata) throws JSONException {
        this.metadata = metadata;
        version = name.group(1);
        code = Integer.parseInt(name.group(2));
        url = "https://github.com/" + REPOSITORY + "/releases/download/v" + version + "/" + name.group();
        digest = asset.getString("digest");
        size = asset.getLong("size");
        String plain = body.replaceAll("(?m)^#{1,6} +", "").replace("**", "")
                .replaceAll("\\[([^\\]]+)\\]\\([^)]+\\)", "$1").trim();
        notes = plain.length() > 1200 ? plain.substring(0, 1200) + "…" : plain;
    }

    static GitHubRelease latest() throws IOException, JSONException {
        HttpURLConnection request = connect(LATEST);
        request.setRequestProperty("Accept", "application/vnd.github+json");
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                request.getInputStream(), StandardCharsets.UTF_8))) {
            StringBuilder body = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) body.append(line);
            return parse(body.toString());
        } finally {
            request.disconnect();
        }
    }

    // Cached release data follows the same validation rules as a network response.
    static GitHubRelease parse(String metadata) throws IOException, JSONException {
        JSONObject release = new JSONObject(metadata);
        if (release.optBoolean("draft") || release.optBoolean("prerelease"))
            throw new IOException("Not a stable release");
        JSONArray assets = release.getJSONArray("assets");
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.getJSONObject(i);
            Matcher name = APK.matcher(asset.getString("name"));
            if (name.matches() && "uploaded".equals(asset.getString("state"))
                    && ("v" + name.group(1)).equals(release.getString("tag_name"))) {
                GitHubRelease result = new GitHubRelease(asset, name, release.optString("body", ""), metadata);
                if (result.size > 0 && result.size <= 100_000_000
                        && result.digest.matches("sha256:[0-9a-f]{64}")) return result;
            }
        }
        throw new IOException("Missing APK or digest");
    }

    private static HttpURLConnection connect(String url) throws IOException {
        HttpURLConnection request = (HttpURLConnection) new URL(url).openConnection();
        request.setUseCaches(false);
        request.setConnectTimeout(10000);
        request.setReadTimeout(20000);
        request.setRequestProperty("User-Agent", "QUANGLN-GPS/" + BuildConfig.VERSION_NAME);
        return request;
    }

    File download(Context context) throws IOException, GeneralSecurityException, PackageManager.NameNotFoundException {
        File folder = new File(context.getCacheDir(), "updates");
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Cache unavailable");
        File apk = File.createTempFile("update-", ".apk", folder);
        boolean valid = false;
        try {
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            HttpURLConnection request = connect(url);
            try (InputStream in = request.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                byte[] buffer = new byte[32768];
                long total = 0;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (Thread.currentThread().isInterrupted() || total > size) throw new IOException("Invalid download");
                    hash.update(buffer, 0, read);
                    out.write(buffer, 0, read);
                }
                if (total != size) throw new IOException("Incomplete APK");
            } finally {
                request.disconnect();
            }
            StringBuilder actual = new StringBuilder("sha256:");
            for (byte b : hash.digest()) {
                actual.append(Character.forDigit((b >> 4) & 15, 16));
                actual.append(Character.forDigit(b & 15, 16));
            }
            if (!digest.contentEquals(actual)) throw new GeneralSecurityException("Digest mismatch");
            verifyPackage(context.getPackageManager(), apk);
            valid = true;
            return apk;
        } finally {
            if (!valid) apk.delete();
        }
    }

    @SuppressWarnings("deprecation")
    private void verifyPackage(PackageManager manager, File apk)
            throws PackageManager.NameNotFoundException, GeneralSecurityException {
        PackageInfo current = manager.getPackageInfo(BuildConfig.APPLICATION_ID, PackageManager.GET_SIGNATURES);
        PackageInfo candidate = manager.getPackageArchiveInfo(apk.getPath(), PackageManager.GET_SIGNATURES);
        Signature[] trusted = current.signatures;
        if (candidate == null || !current.packageName.equals(candidate.packageName)
                || candidate.versionCode != code || code <= current.versionCode
                || !version.equals(candidate.versionName) || trusted == null || trusted.length != 1
                || !Arrays.equals(trusted, candidate.signatures)) {
            throw new GeneralSecurityException("Incompatible update");
        }
    }
}
