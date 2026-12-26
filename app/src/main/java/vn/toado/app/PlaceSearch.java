package vn.toado.app;

import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

final class PlaceSearch {
    final String name, address;
    final double latitude, longitude;

    private PlaceSearch(JSONObject properties, double lat, double lon) {
        latitude = lat;
        longitude = lon;
        String title = properties.optString("name").trim();
        String street = (properties.optString("housenumber") + " " + properties.optString("street")).trim();
        Set<String> parts = new LinkedHashSet<>();
        if (!street.isEmpty()) parts.add(street);
        for (String field : new String[]{"district", "city", "county", "state", "country"}) {
            String value = properties.optString(field).trim();
            if (!value.isEmpty()) parts.add(value);
        }
        if (title.isEmpty() && !parts.isEmpty()) title = parts.iterator().next();
        parts.remove(title);
        name = title;
        address = String.join(", ", parts);
    }

    static List<PlaceSearch> find(String query) throws IOException, JSONException {
        Uri url = Uri.parse("https://photon.komoot.io/api/").buildUpon()
                .appendQueryParameter("q", query).appendQueryParameter("limit", "6").build();
        HttpURLConnection connection = (HttpURLConnection) new URL(url.toString()).openConnection();
        connection.setConnectTimeout(8000);
        connection.setReadTimeout(12000);
        connection.setRequestProperty("User-Agent", "QUANGLN-GPS/" + BuildConfig.VERSION_NAME + " (Android; vn.toado.app)");
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                connection.getInputStream(), StandardCharsets.UTF_8))) {
            StringBuilder response = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) response.append(line);
            JSONArray features = new JSONObject(response.toString()).getJSONArray("features");
            List<PlaceSearch> results = new ArrayList<>();
            for (int i = 0; i < features.length(); i++) {
                JSONObject feature = features.optJSONObject(i);
                if (feature == null) continue;
                JSONObject properties = feature.optJSONObject("properties");
                JSONObject geometry = feature.optJSONObject("geometry");
                if (properties == null || geometry == null) continue;
                JSONArray coords = geometry.optJSONArray("coordinates");
                if (coords == null) continue;
                // GeoJSON orders a point as longitude, latitude.
                double lon = coords.optDouble(0);
                double lat = coords.optDouble(1);
                if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                    PlaceSearch place = new PlaceSearch(properties, lat, lon);
                    if (!place.name.isEmpty()) results.add(place);
                }
            }
            return results;
        } finally {
            connection.disconnect();
        }
    }
}
