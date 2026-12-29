package vn.toado.app;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Match only fixed navigation instructions, never arbitrary street names. */
final class VietnamesePrompts {
    private VietnamesePrompts() {}
    private static final Pattern DISTANCE = Pattern.compile("^(sau|phía trước) (\\d{1,3}) mét,\\s*");
    private static final Pattern LIMIT = Pattern.compile("giới hạn(?: tốc độ)?\\s*(?:·\\s*)?(\\d{1,3})\\b");
    private static final String[][] ACTIONS = {
            {"rẽ trái","left"}, {"rẽ phải","right"}, {"chếch trái","slight_left"}, {"chếch phải","slight_right"},
            {"rẽ gấp bên trái","sharp_left"}, {"rẽ gấp bên phải","sharp_right"}, {"quay đầu","uturn"},
            {"giữ bên trái","keep_left"}, {"giữ bên phải","keep_right"}, {"đi thẳng","straight"},
            {"nhập làn","merge"}, {"đi theo lối ra","exit"}, {"vào vòng xuyến","round"},
            {"ra khỏi vòng xuyến","exit_round"}, {"đến chỗ phân nhánh","fork"}, {"điểm dừng","via"},
            {"đang tìm đường","reroute"}, {"bạn đã đến","arrival"}, {"đến gần đích","arrival"},
            {"đến điểm đích","arrival"}, {"đã tới cuối","end"}, {"đi tiếp","next"}, {"đi theo","next"},
            {"camera tốc độ","speedcam"}, {"camera","camera"}, {"đèn","signal"},
            {"có trường học","school"}, {"khu vực trường học","school"}, {"biển dừng","stop"},
            {"dừng lại","stop"}, {"biển nhường","yield"}, {"nhường đường","yield"},
            {"giao cắt đường sắt","rail"}, {"gờ giảm tốc","bump"}, {"trạm thu phí","toll"},
            {"lối sang đường","crossing"}, {"biển giới hạn","limit"}, {"giới hạn","limit"}
    };

    private static String cue(String text) {
        for (String[] pair : ACTIONS) if (text.startsWith(pair[0])) return pair[1];
        return "warning";
    }

    static List<String> select(String message) {
        String text = message.toLowerCase(Locale.ROOT).trim();
        ArrayList<String> clips = new ArrayList<>();
        boolean overspeed = text.startsWith("bạn đang chạy ");
        if (overspeed) clips.add("over");
        Matcher distance = DISTANCE.matcher(text);
        if (distance.find()) {
            int n = Integer.parseInt(distance.group(2));
            if (n >= 5 && n <= 450 && n % 5 == 0) clips.add("d"+n);
            else clips.add("ahead");
            text = text.substring(distance.end());
        }
        if (overspeed || text.startsWith("giới hạn") || text.startsWith("biển giới hạn")) {
            Matcher limit = LIMIT.matcher(text);
            int n = limit.find() ? Integer.parseInt(limit.group(1)) : 0;
            if (n >= 5 && n <= 160 && n % 5 == 0) clips.add("s"+n);
            else if (!overspeed) clips.add("limit");
        } else {
            String[] steps = text.split("\\. sau đó, ", 2);
            clips.add(cue(steps[0]));
            if (steps.length == 2 && !cue(steps[1]).equals("warning")) {
                clips.add("then");
                clips.add(cue(steps[1]));
            }
        }
        return clips;
    }

    static short decode(int value) {
        int u = ~value & 255;
        int sample = (((u & 15) << 3) + 132) << ((u >> 4) & 7);
        return (short) ((u & 128) == 0 ? sample - 132 : 132 - sample);
    }
}
