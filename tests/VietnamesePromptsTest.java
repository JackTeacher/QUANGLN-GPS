package vn.toado.app;

import java.util.Arrays;
import java.nio.file.Files;
import java.nio.file.Path;

public final class VietnamesePromptsTest {
    private static void check(String message, String... expected) {
        if (!VietnamesePrompts.select(message).equals(Arrays.asList(expected))) throw new AssertionError(message);
    }
    public static void main(String[] args) throws Exception {
        check("Sau 150 mét, Rẽ trái, Đường Ba Tháng Hai. Sau đó, Rẽ phải.", "d150","left","then","right");
        check("Sau 10 mét, Chếch phải, Bệnh viện.","d10","slight_right");
        check("Phía trước 200 mét, giới hạn 60 ki lô mét một giờ","d200","s60");
        check("Phía trước 25 mét, Camera tốc độ","d25","speedcam");
        check("Phía trước 45 mét, Đèn tín hiệu giao thông","d45","signal");
        check("Bạn đang chạy 58 ki lô mét một giờ. Giới hạn 50. Hãy giảm tốc độ.","over","s50");
        check("Bạn đang chạy 40 ki lô mét một giờ. Giới hạn 38.","over");
        check("Bạn đã đến gần điểm đích.","arrival");
        check("Sau 100 mét, Đi thẳng, Phố Rẽ Trái.","d100","straight");
        check("Đang tìm đường mới.","reroute");
        for (int n=5; n<=450; n+=5) check("Sau "+n+" mét, Rẽ trái.", "d"+n,"left");
        if (VietnamesePrompts.decode(255)!=0 || VietnamesePrompts.decode(128)!=32124 ||
                VietnamesePrompts.decode(0)!=-32124) throw new AssertionError("audio");
        Path folder=Path.of("app/src/main/assets/vi");
        try (var files=Files.list(folder)) {
            var paths=files.toList();
            if(paths.size()!=158) throw new AssertionError("cue count");
            for(Path p:paths) {
                long power=0;
                byte[] data=Files.readAllBytes(p);
                for(byte b:data) power+=Math.abs(VietnamesePrompts.decode(b));
                if (data.length<2000 || power/data.length<130) throw new AssertionError(p);
            }
        }
        System.out.println("158 bundled Vietnamese prompts, audio levels and navigation phrases passed");
    }
}
