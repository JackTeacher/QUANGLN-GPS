# Ô tô, xe máy và giọng Việt trong QUANGLN GPS 1.6.3

## Cách dùng

1. Trong **Chỉ đường**, chọn **Ô tô** hoặc **Xe máy**. Chọn **Tính đường trên máy** để dùng dữ liệu trong APK khi có mạng. Khi thiết bị ngoại tuyến, ứng dụng tự dùng dữ liệu này. Nếu yêu cầu trực tuyến thất bại, ứng dụng cũng thử tính cục bộ.
2. Xem khoảng cách từ ghim tới đường và kiểm tra phương tiện trước khi chọn **Dẫn đường**. Có thể thêm tối đa năm điểm dừng. Tùy chọn **Tự tính lại tuyến** giữ những điểm dừng chưa đi qua. Không cần tải thêm gói hay nhập khóa API.
3. Để thử khi dừng xe, vào **Thiết lập → Cảnh báo tốc độ → Giọng Việt → Nghe thử cảnh báo**. Nếu máy không đọc đúng, bật **Luôn dùng giọng có sẵn** rồi thử lại. Kiểm tra âm lượng phương tiện và đầu ra Bluetooth. Có thể bật **Đọc thử khi mô phỏng** rồi chọn **Các bước → Xem thử dẫn đường**. Mô phỏng không phát cảnh báo vượt tốc độ giả.
4. Để dùng cả nền bản đồ giản lược, mở **Hành trình → Bản đồ ngoại tuyến**. Tìm địa điểm bằng **Việt Nam · trên máy**. Khi chọn tính đường trên máy, nếu vẫn dùng bản đồ trực tuyến hay gợi ý trực tuyến, các dịch vụ tương ứng vẫn dùng mạng.

## Cách chọn tuyến

- Dữ liệu mạng đường chia theo ô 0,25 độ. 1.212 tệp gồm phần đường chính và phần đường địa phương. Có 5.566.390 đoạn đã mã hóa, tính cả phần tiếp giáp giữa ô. Dùng chung mã nút OSM để nối đường, giữ riêng các nhánh khác tầng. Một đường có thể được chia thành nhiều đoạn.
- Ứng dụng tìm điểm nối nằm trong cùng mạng đường liên thông. Giới hạn tìm đường gần ghim là 60 m ở hai đầu và 35 m tại điểm dừng. Nếu ghim cách đầu hoặc cuối tuyến hơn 15 m, màn hình thông báo độ lệch. Không vẽ đoạn thẳng xuyên nhà để nối tới ghim.
- Khi tìm đường, ứng dụng xét quyền đi theo phương tiện, chiều đi và chuỗi đường tại chỗ cấm rẽ. Đồ thị dùng 5.615 quy tắc đã tách theo loại xe, không phải số lượng biển ngoài thực địa. Hồ sơ xe máy loại đường và nhánh cao tốc đã gắn thẻ. Hồ sơ ô tô tránh một số lối hẹp và đoạn có giới hạn kích thước chưa biết xe có đáp ứng hay không. Khi tính ngoại tuyến, tùy chọn tránh phí và tránh cao tốc loại những đoạn nhận diện được.
- Tuyến ngắn ưu tiên chiều dài trong phần mạng đã nạp. Các chế độ còn lại cân nhắc loại đường, vận tốc ước tính và chuyển đường. Thời gian, chi phí và mức tiết kiệm chỉ là ước tính. Chưa đo mật độ giao thông, tình trạng đóng đường hoặc nhiên liệu thực tế.
- Với chặng dài, hệ thống ưu tiên đường chính giữa hai vùng đầu cuối để hạn chế bộ nhớ. Các tuyến trên 180 km theo đường thẳng có thể cần nạp toàn bộ mạng đường chính. Nếu vượt giới hạn dữ liệu, thời gian hoặc số nút tìm kiếm, hãy tách hành trình. Đường không kết nối, đường chỉ đi bộ, phà hoặc vùng chưa khảo sát có thể không có tuyến. Một số hạn chế có điều kiện được áp dụng thận trọng cho mọi thời điểm. Chưa hỗ trợ đầy đủ mọi quan hệ phức tạp, giờ cấm hoặc kích thước xe.
- Xem quy ước [chiều đi](https://wiki.openstreetmap.org/wiki/Key:oneway), [hạn chế rẽ](https://wiki.openstreetmap.org/wiki/Relation:restriction) và [hướng làn](https://wiki.openstreetmap.org/wiki/Key:turn:lanes) của OpenStreetMap.

## Làn và cảnh báo

Mã đường của tuyến ngoại tuyến được dùng để đối chiếu với đoạn có thông tin tốc độ. Khi tuyến chuyển đoạn hoặc chưa xác định được giới hạn, ứng dụng có thể ẩn số tốc độ giới hạn. Các điểm cảnh báo có liên kết với đường được kiểm tra thêm theo mã đường khi có dữ liệu. Chỉ mục chứa 19.884 vị trí nút đã liên kết và 1.593 đường có danh sách hướng làn theo chiều.

Với ô tô, gợi ý làn cần đồng thời có mũi tên làn đầy đủ, đúng chiều, khớp với đường tiếp cận và hình học chỗ rẽ. Với xe máy, app chỉ hiển thị sơ đồ tham khảo khi đủ dữ liệu. GPS không xác định được người dùng đang ở làn nào. Biển, vạch đường, chiều lưu thông và hướng dẫn tại chỗ cần được ưu tiên. Dữ liệu mở có thể thiếu hoặc đã thay đổi.

## Giọng Việt

Sau khi thử chọn tiếng Việt bằng [Android TextToSpeech](https://developer.android.com/reference/android/speech/tts/TextToSpeech), ứng dụng kiểm tra giọng cục bộ. Nếu không có giọng phù hợp, khởi tạo chậm, phát lỗi hoặc người dùng chọn giọng có sẵn, ứng dụng dùng các đoạn âm thanh có trong APK. Hủy câu cũ khi dừng hoặc đổi chỉ dẫn. Bộ câu đọc khoảng cách, hướng rẽ và các cảnh báo thông dụng. Tên đường và số đo vận tốc chi tiết cần giọng hệ thống.

158 đoạn âm thanh do dự án tổng hợp bằng Piper với [vi_VN-vais1000-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD). Mô hình ghi nguồn [ngữ liệu VAIS-1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Câu tiếng Việt được tổng hợp, cắt khoảng lặng, đổi sang 16 kHz mono và mã hóa µ-law. Không đóng gói mô hình hay công cụ Piper trong APK.

## Dựng lại dữ liệu và kiểm thử

Dữ liệu đường đi trong `app/src/main/assets/map/drive` là cơ sở dữ liệu phái sinh từ [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html) ngày 25/12/2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Các tệp mạng đường và âm thanh được phát hành cùng APK. Chức năng cập nhật các gói JSON trước đây vẫn độc lập.

Với Python 3.12, osmium, NumPy và piper-tts 1.9.3, chạy các lệnh sau từ thư mục gốc. Dùng đúng bản trích xuất tương ứng với các lớp làn và tốc độ. Tệp cấu hình .onnx.json nằm cùng thư mục với mô hình.

```text
python tools/build_motor.py vietnam-261225.osm.pbf
python tools/build_turns.py vietnam-261225.osm.pbf
python tools/build_prompts.py vi_VN-vais1000-medium.onnx
python tests/motor_access.py
node tests/motor.test.js
node --expose-gc tests/vietnam-motor.test.js
node tests/personal.smoke.js
javac -encoding UTF-8 -d app/build/drive163 app/src/main/java/vn/toado/app/VietnamesePrompts.java tests/VietnamesePromptsTest.java
java -cp app/build/drive163 vn.toado.app.VietnamesePromptsTest
```

Bài kiểm thử giao diện cần Chrome và Playwright Core. Có thể đặt CHROME_PATH và PLAYWRIGHT_DIR. Các bài kiểm thử dùng 18 cặp điểm, mỗi cặp chạy cả hai loại xe, bao gồm TP.HCM – Hà Nội, TP.HCM – Cần Thơ, Huế – Đà Nẵng và Hà Nội – Hải Phòng. Mục đích là phát hiện lỗi dữ liệu, mất kết nối giữa các ô, nhầm phương tiện hoặc sai thứ tự bước. Đây chưa phải phép đo tỷ lệ đúng tuyến, độ phủ cảnh báo hay trải nghiệm trên điện thoại thật.
