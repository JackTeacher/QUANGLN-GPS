# QUANGLN GPS

Ứng dụng Android để tìm địa điểm, xem tuyến đường, theo dõi cảnh báo giao thông và giả lập GPS. Tác giả **Lương Ngọc Quảng**.

[Tải APK đã phát hành](https://github.com/JackTeacher/QUANGLN-GPS/releases/latest) · [Lịch sử thay đổi](CHANGELOG.md)

## Phiên bản

| Phiên bản | Mã Android | Trạng thái |
| --- | --- | --- |
| 1.6.3 | 27 | Ô tô, xe máy ngoại tuyến và giọng Việt |
| 1.6.2 | 26 | Đi bộ ngoại tuyến và hiệu năng |
| 1.6.1 | 25 | Giọng Việt và cảnh báo |
| 1.6.0 | 24 | Quản lý nhiều xe |
| 1.5.9 | 23 | Số nhà, hẻm và cổng vào |
| 1.5.8 | 22 | Tìm toàn quốc trên máy, chỗ đỗ xe, quản lý dữ liệu cá nhân |
| 1.5.7 | 21 | Đối chiếu tuyến, làn trước giao lộ và giới hạn tốc độ trên máy |
| 1.5.6 | 20 | Hành trình, dẫn đường nhiều điểm và ngoại tuyến thử nghiệm |
| 1.5.5 | 19 | Tự hiện thông báo bản mới khi mở ứng dụng |
| 1.5.4 | 18 | Theo dõi đúng chặng và kiểm tra làn trước lượt rẽ |
| 1.5.3 | 17 | Danh mục địa điểm Việt Nam, sơ đồ làn và biểu tượng phương tiện |
| 1.5.2 | 16 | Tìm vị trí mô phỏng, lớp giao thông 4D/5D, nền tối và logo LNQ |
| 1.5.1 | 15 | Mô phỏng vị trí trong ứng dụng bằng ghim và cảm biến |
| [1.5.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.5.0) | 14 | Bản đồ chi tiết, địa hình 4D và góc nhìn 5D |
| [1.4.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.4.0) | 13 | Giọng Việt, cảnh báo vượt tốc độ và giao diện sáng tối |
| [1.3.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.3.0) | 12 | Dữ liệu nội thành TP.HCM, dẫn đường và cảnh báo |
| [1.2.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.2.0) | 11 | Tìm theo khoảng cách và chọn phương tiện |
| [1.1.1](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.1.1) | 10 | Thông báo cập nhật tự động |
| [1.1.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.1.0) | 9 | Bản OTA có chỉ đường và cảnh báo |
| 1.0.2 | 8 | Bản đầu tiên công khai mã nguồn |
| 1.0.1 | 7 | APK xem trước trên máy tác giả |
| [1.0.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.0.0) | 6 | Bản OTA đầu tiên trên GitHub |

Nhánh `main` có thể có tính năng mới hơn APK công khai. Các bản trước 1.0.2 chưa có lịch sử mã nguồn trong kho này.

## Số nhà, hẻm và cổng vào · 1.5.9

Nhập số nhà và tên đường trong **Tìm địa điểm**. Tab lân cận đối chiếu số nhà trong 50 km, tab Việt Nam dùng toàn bộ chỉ mục. Chạm tên địa điểm → **Lối vào gần ghim** để xem cổng trong 350 m hoặc tự đánh dấu. Luôn kiểm tra quyền đi qua cổng. Tọa độ tâm công trình và vị trí nội suy không xác định được cửa vào thực tế.

Chỉ mục `vn/a0.json` đến `vn/a31.json` và `walk_gates.json` được tạo bằng `python tools/build_addresses.py vietnam-latest.osm.pbf`, cùng bản trích xuất Geofabrik Việt Nam 25/12/2026, © OpenStreetMap contributors, ODbL 1.0. Sau khi dựng lại chạy `python tools/package_map.py`.

## Quản lý nhiều xe · 1.6.0

Vào **Hành trình → Xe của tôi** để thêm xe, nhập số km trên công-tơ-mét, lần bảo dưỡng trước và chu kỳ. Mỗi loại phương tiện có thể chọn một xe đang dùng. Mở **Chỉ đường** để đổi xe hoặc dùng định mức chung. Khi bật ghi hành trình, chuyến GPS thật từ 20 m được cộng vào xe. Kiểm tra và điều chỉnh theo đồng hồ xe khi cần. Dữ liệu mô phỏng không được cộng.

Dự toán theo định mức tách riêng với khoản chi thực tế. Khoản **Bảo dưỡng** đặt lại chu kỳ theo km đã ghi. Xóa hồ sơ không xóa nhật ký chuyến đi, xóa nhật ký không xóa hồ sơ xe. Các khoản chi và hồ sơ lưu cục bộ.

## Giọng Việt và cảnh báo · 1.6.1

Vào **Thiết lập → Cảnh báo tốc độ** hoặc chọn âm thanh trước khi dẫn đường. Chế độ **Giọng Việt** dùng giọng trên máy. Tắt **Đọc hướng rẽ** để chỉ nghe cảnh báo. **Chỉ dẫn ngắn** bỏ tên đường và lượt rẽ thứ hai. **Nhắc rẽ sớm** tăng khoảng cách nhắc lần đầu theo tốc độ. **Giảm lời nhắc phụ** hạn chế thông báo ít cấp thiết. Đèn tín hiệu chỉ có vị trí, không có trạng thái trực tiếp.

Ứng dụng đánh giá lại mỗi lần cập nhật vị trí, hủy lời nhắc cũ và hạn chế lặp cùng cảnh báo trong 90 giây. Vượt tốc độ vẫn dùng chu kỳ riêng. Cần kiểm tra giọng và âm lượng khi xe đang dừng. Chất lượng âm thanh còn phụ thuộc máy và thiết bị Bluetooth.

## Đi bộ ngoại tuyến và hiệu năng · 1.6.2

Trong **Hành trình → Bản đồ ngoại tuyến**, kiểm tra vùng của ghim. Khi mất mạng, chọn **Đi bộ** với điểm đầu, các điểm dừng và đích trong cùng một vùng trung tâm có đường kết nối. Có 11 vùng thử nghiệm gồm TP.HCM, Hà Nội, Đà Nẵng, Hải Phòng, Huế, Nha Trang, Đà Lạt, Vũng Tàu, Cần Thơ, Buôn Ma Thuột và Biên Hòa. Phạm vi mỗi vùng nằm trong [build_walk.py](tools/build_walk.py). Từ bản 1.6.3, ô tô và xe máy có thể tính tuyến mới trên máy.

**Tự giảm chi tiết 4D/5D** được bật sẵn. Khi kéo bản đồ liên tục bị chậm, ứng dụng giảm độ phân giải và ẩn các hiệu ứng nặng. Đổi góc nhìn để thử lại. **Tiết kiệm pin** có thể bật riêng. Chưa đo pin, RAM hay nhiệt độ trên điện thoại.

Dùng cùng bản trích xuất Geofabrik Việt Nam ngày 25/12/2026 với chỉ mục địa chỉ. Tạo lại bằng `python tools/build_walk.py vietnam-latest.osm.pbf` rồi `python tools/package_map.py`. Chạy `node tests/offline.test.js` để kiểm tra một cặp điểm mỗi vùng, đường một chiều, cầu thang và phản ứng khi tốc độ vẽ giảm.

## Ô tô, xe máy ngoại tuyến và giọng Việt · 1.6.3

Mở **Chỉ đường → Ô tô** hoặc **Xe máy → Tính đường trên máy**. Khi không có mạng, ứng dụng tự dùng dữ liệu trong APK. Chọn **Hành trình → Bản đồ ngoại tuyến** để dùng cả nền 2D giản lược. Tùy chọn **Tự tính lại tuyến** có thể dùng với GPS thật. Tính tuyến trên máy không gọi nhà cung cấp tuyến. Nếu đang dùng nền trực tuyến hoặc tìm địa chỉ trực tuyến, các phần này vẫn có thể dùng mạng.

Trong **Thiết lập → Cảnh báo tốc độ → Giọng Việt**, chọn **Nghe thử cảnh báo**. Bật **Luôn dùng giọng có sẵn** để dùng giọng Việt đi kèm ứng dụng. Giọng này đọc khoảng cách, thao tác chính và cảnh báo thông dụng. Đọc tên đường và vận tốc chi tiết cần giọng hệ thống phù hợp. **Đọc thử khi mô phỏng** chỉ đọc chỉ dẫn tuyến, không cảnh báo vượt tốc độ mô phỏng.

Xem [phạm vi dữ liệu, cách dựng và kiểm thử 1.6.3](docs/NGOAI-TUYEN-1.6.3.md).

## Tiện ích từ bản 1.5.8

- Trong **Tìm địa điểm**, chọn **Việt Nam · trên máy** trước khi gõ. Nhập tối thiểu 3 ký tự, chẳng hạn `cho ben thanh`. Ứng dụng đọc danh mục khi cần và nhớ chế độ tìm. Danh sách gồm tối đa 30 kết quả trong nhóm khớp nhất, xếp từ gần đến xa theo đường thẳng. Dữ liệu trên máy có thể thiếu tên, địa chỉ hoặc số nhà. Chế độ này áp dụng cho tìm kiếm. Bản đồ nền và tính tuyến có cài đặt mạng riêng.
- Mở **Đã lưu → Chỗ đỗ xe**. Lưu một điểm bằng GPS thật với sai số báo về tối đa 25 m hoặc dùng ghim thủ công. Ghi tầng và ô đỗ. Lúc quay lại, mở **Tìm xe đã đỗ** rồi đo khoảng cách. Cần bấm đo lại sau khi di chuyển. Hướng địa lý và khoảng cách đường thẳng không thể hiện lối đi, vật cản hoặc độ cao. Chọn **Đã lấy xe** để xóa.
- Trong **Đã lưu → Dữ liệu cá nhân**, kiểm tra dung lượng bảy nhóm, tắt lưu mục gần đây hoặc chọn nhóm cần xóa. Ghim đang chọn, bản sao ở nhóm khác, tùy chọn và tệp GPX đã xuất vẫn còn. GPX rút gọn giữ đoạn liên tục dài nhất ngoài hai vùng 200 m. Vẫn có thể nhận ra lộ trình.

Xem [đánh giá và kế hoạch kiểm chứng](docs/DANH-GIA-1.5.8.md). Chạy `python tools/audit_map.py` để đối chiếu các số liệu và `node tests/personal.test.js` để kiểm tra tiện ích.

## Độ chính xác khi dẫn đường từ bản 1.5.7

- Ứng dụng kiểm tra hình học từng lượt rẽ và độ dịch chuyển giữa các lần định vị. Một lần GPS nhảy xa cần được xác nhận lại. Nếu tuyến tính lại về muộn, ứng dụng kiểm tra vị trí hiện tại trên phần đầu tuyến mới và các điểm dừng còn lại.
- Bảng **Làn theo tuyến** đối chiếu thêm mũi tên theo chiều đi sát giao lộ, hình dạng lượt rẽ và số làn dọc đoạn tiếp cận. Bảng có thể ẩn khi các nhánh sát nhau, đường có điều kiện hoặc thiếu thông tin. Thu nhỏ bản đồ không làm mất dữ liệu đối chiếu. GPS không xác định xe đang ở làn nào.
- Khi có tuyến ô tô hoặc xe máy, ứng dụng chỉ so sánh tốc độ khi sai số GPS tối đa 12 m, khoảng cách tới tuyến tối đa 6 m và đoạn có giới hạn khớp với tuyến. Khi chỉ bật cảnh báo, ứng dụng cần thêm các vị trí gần đây để xác định chiều di chuyển. Nếu giới hạn phụ thuộc giờ, làn hoặc chưa xác định được chiều áp dụng, hãy xem biển báo tại chỗ.
- Dữ liệu theo ô trong [vn](app/src/main/assets/map/vn) từ cùng bản trích xuất Geofabrik Việt Nam ngày 25/12/2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Chỉ mục `speeds.json` liệt kê 148 tệp `s` chứa 69.381 phần hình học từ 45.772 đường OSM có thẻ tốc độ. Một phần có thể được lập chỉ mục ở nhiều ô. Xem quy ước [giới hạn theo chiều đường](https://wiki.openstreetmap.org/wiki/Key:maxspeed) và [hướng đèn tín hiệu](https://wiki.openstreetmap.org/wiki/Key:traffic_signals:direction). Hướng tiếp cận được tính từ thứ tự các nút trên đường cho 6.209 điểm, gồm 4.966 đèn tín hiệu. Ứng dụng không đo trạng thái đèn hay ùn tắc trực tiếp.
- Để tạo lại với Python và osmium, chạy lần lượt `python tools/build_vietnam.py vietnam-latest.osm.pbf`, `python tools/build_speed.py vietnam-latest.osm.pbf`, `python tools/build_traffic.py vietnam-latest.osm.pbf` và `python tools/package_map.py`. Chạy `node tests/accuracy.test.js` để kiểm tra dữ liệu và các tình huống mô phỏng. Mẫu 10 khu vực dùng để kiểm tra kỹ thuật, không đo tỷ lệ bao phủ toàn quốc.

## Hành trình từ bản 1.5.6

Mở **Hành trình** trên bản đồ hoặc **Đã lưu → Hành trình của tôi**. Ở đây có tùy chọn dẫn đường, nhật ký, quản lý dữ liệu, đọc GPX và mô phỏng điều khiển tay. Android chỉ theo dõi nền nếu bạn bật **Tiếp tục khi tắt màn hình** trước khi bắt đầu. Khi đó có thể dừng từ thông báo GPS hoặc trong app. Phiên không tự khởi động lại nếu Android đóng ứng dụng. Giọng nói và cập nhật nền còn phụ thuộc thiết bị và khả năng chạy WebView.

- **Chỉ đường** hỗ trợ tối đa 5 điểm dừng theo thứ tự. Các điểm được gửi đến nhà cung cấp khi tính trực tuyến. Tùy chọn hạn chế phí hoặc cao tốc dành cho ô tô sẽ ưu tiên dùng Valhalla và không bảo đảm tránh hết. **Các bước** có mục lưu, xuất GPX và tìm điểm dừng gần 30 km đầu tuyến. Chọn điểm để tính lại và xem chênh lệch thời gian trước khi đổi. Xe buýt vẫn chỉ tra cứu hai đầu trong ứng dụng ngoài.
- Bật **Tự tính lại tuyến** để gửi vị trí mới khi lệch liên tục ít nhất 4,5 giây, GPS có sai số báo cáo tối đa 16 m và có di chuyển. Khoảng chờ sau mỗi lần tự yêu cầu là 30 giây. Nếu muốn tự kiểm tra trước, giữ tùy chọn này tắt. **Giọng Việt** dùng giọng ngoại tuyến trên máy. Tắt **Đọc hướng rẽ** để chỉ nghe cảnh báo.
- **Ghi hành trình** mặc định tắt. Khi bật, lưu tối đa 20 chuyến GPS thật sau khi kết thúc, tối đa 5.000 điểm mỗi chuyến. Ghi khi di chuyển nên có thể bỏ qua đoạn dừng và đoạn mất tín hiệu. Thống kê dùng các chuyến còn lưu. Từ 1.5.8, số mét ô tô và xe máy được cộng dồn khi chuyến cũ tự bị loại. Chuyến đã mất trước nâng cấp không thể khôi phục. Xóa toàn bộ nhật ký cũng xóa số km bảo dưỡng. Lưu riêng tối đa 12 tuyến tùy dung lượng. Tệp GPX được chọn bằng Android, nhập một chặng tối đa 4 MB và 30.000 điểm. Khi xuất rút gọn, app giữ đoạn liên tục dài nhất nằm ngoài bán kính 200 m quanh hai đầu. Tệp vẫn có thể tiết lộ vị trí cá nhân.
- Chạm tên điểm đến → **Lối vào gần ghim** để kiểm tra cổng hoặc tự lưu ghim. Cổng gần đó có thể thuộc địa chỉ khác. **Ghi chú bản đồ** chỉ lưu riêng, không ảnh hưởng chỉ dẫn.
- Khi mô phỏng tuyến, mở **Các bước** để tạm dừng, thay tốc độ, tua đến lượt rẽ, thử mất GPS hoặc dừng mô phỏng ở đèn. Dừng 5 giây là kịch bản thử, không thể hiện pha đèn thực.
- **Bản đồ ngoại tuyến** dùng nền giản lược theo các đường đã có dữ liệu. Đi bộ thử nghiệm trong các khung trung tâm ghi trong [build_walk.py](tools/build_walk.py). Điểm ghim có thể cách nút đường tới 80 m. Bản thử chưa kiểm tra hết vỉa hè, lối qua đường và hạn chế theo giờ. Đối chiếu điều kiện thực tế trước khi đi. Từ 1.6.3, ô tô và xe máy có thể dùng mạng đường Việt Nam đi kèm. Không có nguồn giao thông trực tiếp.
- Khi tải thêm gói, máy đọc danh mục và các tệp JSON từ nhánh main trên GitHub, đối chiếu dung lượng và SHA-256 của từng tệp rồi thay dữ liệu bằng một giao dịch IndexedDB. Lưu một lần khôi phục. Tên ô tải tiết lộ vùng đã chọn. Mở lại ứng dụng để toàn bộ bộ nhớ đệm dùng gói mới. Cập nhật gói không thay APK.
- Chạy `node tests/journey.test.js` để kiểm tra thuật toán, ba vùng đi bộ ban đầu và mã kiểm tra các gói. Các kiểm thử này không thay thế chạy thử thực địa.

## Kiểm tra tuyến và làn từ bản 1.5.4

Khi đi qua cùng một giao lộ nhiều lần, ứng dụng đối chiếu vị trí mới với tiến độ gần nhất. Nếu vị trí không khớp, hãy kiểm tra điểm đi và tuyến trước khi chọn **Tính lại tuyến**. Ứng dụng thông báo khi đầu hoặc cuối tuyến cách điểm đã chọn hơn 30 m và loại phương án lệch quá 300 m. Đây là các ngưỡng xử lý của ứng dụng.

Khi lái ô tô, bảng **Làn theo tuyến** có thể xuất hiện trong khoảng 10–180 m trước lượt rẽ. Nền xanh sáng đánh dấu những làn mà [OSRM](https://project-osrm.org/docs/v5.24.0/api/#lane-object) trả về là phù hợp với thao tác sắp tới. Ứng dụng yêu cầu GPS báo sai số tối đa 10 m, khoảng cách tới tuyến tối đa 6 m và đoạn đường trên máy có số làn theo chiều đi khớp. Các mũi tên thường chỉ mô tả hướng được ghi trên bản đồ. Ứng dụng không xác định làn thực tế của xe. Luôn theo hướng dẫn tại chỗ.

Chạy `node tests/guidance.test.js` để kiểm tra các trường hợp giao lộ lặp lại, sai hướng, lệch tuyến và thông tin làn không khớp.

## Địa điểm và làn đường từ bản 1.5.3

Mở **Danh mục** ở 2D/3D hoặc chạm biểu tượng ô vuông bên cạnh nút cài đặt ở 4D/5D và trên màn hình thấp. Chọn loại địa điểm trong bốn nhóm. Có thể tìm quanh tâm bản đồ, ghim hoặc vị trí mô phỏng. Danh sách hiển thị tối đa 40 điểm gần nhất trong 5 km, có thể mở rộng đến 25 km. **Xem trên bản đồ** bật bộ lọc. Chạm dấu × trên tên bộ lọc để hiện lại các loại khác. Phóng gần để xem thêm biểu tượng.

Danh mục có 38 loại riêng biệt. Thư viện nằm trong hai nhóm. Nhạc sống có một điểm được gắn thẻ trong bản trích xuất và 11 gợi ý theo tên được ghi chú riêng. Giao tận nơi và mua mang đi dựa trên thông tin đã gắn thẻ. Nên kiểm tra với cửa hàng. Điểm đại diện khuôn viên có thể cách xa cổng vào.

Mở **Chi tiết bản đồ → Làn đường**. Ở mức phóng 16 trở lên trên bản đồ MapLibre, ứng dụng vẽ sơ đồ làn tại đoạn có thông tin. Chạm đoạn đường để xem số làn, phân chia hai chiều và hướng rẽ nếu có. Mỗi nhóm mũi tên được đọc từ trái sang phải theo chiều di chuyển. Vạch và bề rộng là minh họa theo tim đường. Trình xem 2D dự phòng chỉ tô đoạn đường và cho xem thông tin khi chạm.

Trong **Chỉ đường → Các bước → Xem thử dẫn đường** hoặc khi dẫn đường thật, biểu tượng thay đổi theo ô tô, xe máy, xe đạp hoặc đi bộ. Xe buýt tiếp tục mở Google Maps. Với ô tô và xe máy, khi tuyến khớp với một đoạn có dữ liệu, nhãn **Tổng** cho biết tổng số làn nếu chưa rõ số làn theo chiều đi. Ứng dụng không xác định bạn đang ở làn nào. Dữ liệu đường có thể thiếu hoặc cũ. Hãy ưu tiên biển báo và vạch kẻ tại chỗ.

## Khám phá bản đồ từ bản 1.5.0

Bốn nút góc nhìn nằm dưới ô tìm kiếm. Chạm biểu tượng thanh trượt bên cạnh để bật hoặc tắt lớp số nhà, địa điểm, lối đi nhỏ và khối công trình. Phóng gần đến mức 17 để xem số nhà khi có dữ liệu. Chạm trực tiếp nhãn địa điểm hoặc số nhà để chọn. Một số nền ảnh có sẵn chữ và ký hiệu riêng.

| Chế độ | Cách dùng |
| --- | --- |
| 2D | Xem mặt bằng và tên đường. |
| 3D | Nghiêng bản đồ để xem khối nhà. Nền địa hình có thêm độ cao. |
| 4D | Tìm Fansipan rồi chọn **Toàn cảnh** để xem dãy núi. Chọn **Cận cảnh** để quay lại ghim. |
| 5D | Tìm Landmark 81 và bấm nút toàn màn hình. Chọn **Xoay 360°** để xem từ nhiều hướng. Chạm bản đồ hoặc **Dừng xoay** để dừng. |

4D và 5D là hai góc nhìn do ứng dụng đặt tên. Cả hai dùng lưới độ cao [Mapzen](https://registry.opendata.aws/terrain-tiles/) với hệ số chiều đứng 1,25. Ứng dụng dùng dữ liệu hình khối của [OpenFreeMap](https://openfreemap.org/). Chiều cao mô hình có thể là ước tính. Màu, cửa sổ và bóng được mô phỏng, không phải ảnh chụp. Ở nơi thiếu dữ liệu, công trình có thể không hiện. Khi xem tuyến, ứng dụng ẩn bớt chi tiết và tắt địa hình nổi. Nếu máy thiếu WebGL 2, ứng dụng dùng bản đồ 2D dự phòng.

Từ bản 1.5.2, chọn **4D** hoặc **5D** rồi mở **Giao thông**. Bảy nhóm gồm camera, đèn tín hiệu, biển báo, giới hạn tốc độ, điểm cần chú ý, lối qua đường và tiện ích dọc đường. Ứng dụng ghi nhớ từng lựa chọn. Phóng gần để hiện thêm biểu tượng. Chạm một điểm để xem chi tiết hoặc đặt ghim. **Xem điểm gần tâm bản đồ** liệt kê tối đa ba điểm mỗi nhóm đang bật, theo khoảng cách thẳng trong bán kính 3,8 km.

Đèn tín hiệu chỉ có thông tin vị trí. Ứng dụng không hiển thị pha đèn, hình ảnh trực tiếp hay xác nhận chức năng xử phạt của camera. Mốc tốc độ viền xám biểu thị thông tin trên đoạn đường. Biển viền đỏ có tọa độ biển theo bản đồ. Dữ liệu có thể thiếu hoặc đã thay đổi. Hãy tuân theo tín hiệu và biển báo thực tế.

## Dẫn đường từ bản 1.4.0

Màn hình hiển thị **Tới sau …**, quãng đường còn lại, giờ đến và tiến độ. Nhãn **Mô phỏng** xuất hiện khi xem thử. Giao diện theo chế độ sáng tối của Android. Từ bản 1.5.2, khi máy chuyển sang tối, nền vector chuyển sang bảng màu tối, còn nền ảnh vệ tinh, địa hình và OpenStreetMap dạng ảnh được giảm độ sáng. Khi máy về chế độ sáng, ứng dụng khôi phục nền đã chọn.

Mở **Thiết lập → Cảnh báo tốc độ** trước khi đi. Mặc định là **Giọng Việt**, có thể nghe thử hoặc đổi sang **Tiếng bíp** hay **Im lặng**. Khi thiếu giọng Việt hệ thống, ứng dụng dùng bộ câu có sẵn từ 1.6.3. Chọn **Cài giọng Việt** để mở trình cài dữ liệu giọng nói của Android nếu máy hỗ trợ. Nút âm thanh trên bản đồ tắt hoặc bật lại chế độ nghe.

Ứng dụng so sánh tốc độ GPS làm tròn theo km/h với giới hạn tham khảo trên đường đang đi khi dẫn đường ô tô, xe máy hoặc theo dõi cảnh báo. Khi vượt, màn hình hiển thị phần vượt và ứng dụng nhắc lại sau 20 giây nếu tình trạng tiếp diễn. Khi GPS yếu, thiếu giới hạn hoặc đang mô phỏng, ứng dụng không phát cảnh báo vượt tốc độ. Dữ liệu có thể thiếu hoặc sai. Luôn ưu tiên biển báo thực tế.

## Thông báo cập nhật từ bản 1.1.1

Từ bản 1.5.5, khi mở ứng dụng, nếu GitHub Releases có bản ổn định mới hơn bản đang cài, bạn sẽ thấy phiên bản, dung lượng và nội dung thay đổi. Bạn có thể tải APK, nhắc sau 24 giờ hoặc bỏ qua bản đó. Hộp thoại hoạt động cả khi Android chặn thông báo. Khi đang theo dõi GPS liên tục hoặc phát vị trí mô phỏng, ứng dụng tạm ẩn hộp thoại tự động. Bạn vẫn có thể dùng nút cập nhật trên bản đồ.

Các lần kiểm tra tự động khi mở ứng dụng cách nhau ít nhất 5 phút. Nếu vừa kiểm tra hoặc mất kết nối, ứng dụng có thể hiện bản mới đã biết từ lần kiểm tra thành công gần nhất. Lịch nền khoảng 6 giờ một lần khi có mạng, tùy chế độ tiết kiệm pin của Android. Nếu có quyền, Android có thể gửi thông báo im lặng khi phát hiện bản mới trong nền. Việc tải và cài APK cần bạn xác nhận.

Mở **Thiết lập → Thông báo cập nhật** để đổi chế độ tự động và quản lý quyền Android. **Thiết lập → Kiểm tra cập nhật** vẫn hoạt động khi đã tắt tự động, hẹn nhắc lại hoặc bỏ qua một phiên bản.

## Tra cứu và dẫn đường từ bản 1.3.0

Ứng dụng dùng các nguồn công cộng miễn phí, không cần nhập khóa API. Các dịch vụ cộng đồng có hạn mức và có thể tạm ngừng. Phần **Chỉ đường** cho phép mở [lớp giao thông Google Maps](https://developers.google.com/maps/documentation/urls/get-started) quanh đích. Việc xem lớp này diễn ra bên ngoài ứng dụng. Phép tính tuyến trong ứng dụng không có thông tin ùn tắc trực tiếp.

### Tìm số nhà

Dữ liệu nội thành TP.HCM được đóng gói sẵn. Khi tìm theo số nhà, ứng dụng kiểm tra các điểm địa chỉ và đầu hẻm trùng tên đường. Nếu thiếu số nhà, ứng dụng có thể nội suy giữa hai mốc chẵn hoặc lẻ tương ứng, cách nhau tối đa 40 số và 180 m. Ví dụ **402 Nguyễn Duy Dương** được ước tính giữa hai đầu hẻm 394 và 404. Điểm này giúp tìm đoạn đường, có thể lệch cổng nhà. Dùng **Đối chiếu trên Google Maps** để tự kiểm tra hoặc điều chỉnh ghim trước khi đi.

### Chọn tuyến

Gõ tên để xem gợi ý gần đến xa trong số kết quả tìm được. Khoảng cách là đường thẳng từ vị trí thật khi có quyền và định vị thành công. Nếu chưa định vị được hoặc đang giả lập, ứng dụng tính từ ghim. Dòng dưới ô tìm kiếm cho biết mốc đang dùng. Nhấn mũi tên cạnh kết quả để điền tên, nhấn tên để chọn điểm.

Chọn **Chỉ đường** rồi chọn phương tiện và điểm xuất phát. Ô tô, xe máy, xe đạp và đi bộ có tuyến trong ứng dụng. Xe buýt mở Google Maps để tra cứu phương tiện công cộng theo khu vực. Chạm vào số tuyến trên bản đồ để so sánh và đổi tuyến.

- **Cân bằng** ưu tiên quãng đường ngắn và thời gian đi. Với xe cơ giới, ứng dụng còn xét số bước chuyển hướng.
- **Ngắn nhất** chọn tuyến ít mét nhất trong các tuyến dịch vụ trả về.
- **Nhanh nhất** chọn thời gian dự kiến ngắn nhất trong các tuyến dịch vụ trả về.
- **Tiết kiệm** ước tính tương đối từ độ dài, thời gian, số bước chuyển hướng. Mức tiêu thụ thực tế còn phụ thuộc vào xe và cách lái.

Hai lựa chọn cuối dành cho ô tô và xe máy. Sau khi chọn tuyến, mở **Các bước → Xem thử dẫn đường** để chạy thử ngay trên bản đồ. Tốc độ khi xem thử là mô phỏng và ứng dụng không phát vị trí này ra hệ thống.

Khi dẫn đường thật, nút loa cho phép bật tắt âm báo. Ứng dụng lọc các điểm dọc theo 100–420 m phía trước tùy tốc độ và tìm thay đổi giới hạn trên đoạn đường đủ dài. Khi tín hiệu yếu hoặc thiếu giới hạn rõ ràng, ứng dụng không suy đoán tốc độ được phép. Dữ liệu có thể thiếu, cũ hoặc không áp dụng cho chiều đi và loại xe của bạn. Luôn tuân theo biển báo thực tế. Kéo bản đồ để tạm dừng tự căn giữa, nhấn nút định vị để tiếp tục.

## Bản đồ và cảnh báo

1. Gõ tên hoặc địa chỉ vào thanh tìm kiếm, chọn một danh mục quanh ghim hoặc chạm lên bản đồ. Dùng biểu tượng đánh dấu để lưu một địa điểm.
2. Chọn **Chỉ đường**, sau đó chọn phương tiện và điểm xuất phát. **Các bước** hiển thị hướng dẫn từng chặng. **Dẫn đường** cập nhật theo vị trí thật khi ứng dụng đang mở hoặc bạn đã bật theo dõi nền.
3. Chọn **Cảnh báo** để kiểm tra khu vực gần ghim. **Khi di chuyển** dùng vị trí thật, có tùy chọn báo âm. Khi chưa chọn tuyến, cảnh báo dựa trên khoảng cách, có thể gồm đường song song hoặc chiều ngược lại. Dữ liệu không thay thế biển báo thực tế.
4. **Phạt nguội** mở trang của Cục CSGT trong trình duyệt để tự tra cứu. Ứng dụng không lưu biển số hay tự nhận kết quả vi phạm.

Mục **Giả lập GPS** giữ hai chế độ trước đây. Hãy dừng giả lập trước khi định vị thật. Khi giả lập đang chạy, chọn địa điểm mới sẽ đổi cả vị trí giả lập. Chỉ cần bật tùy chọn nhà phát triển nếu dùng tính năng giả lập.

## Giả lập GPS từ bản 1.5.1

Từ bản 1.5.2, mở **Giả lập GPS → Tìm vị trí mô phỏng** và nhập địa chỉ hoặc tên địa điểm. Khi chọn kết quả, ứng dụng trở lại hộp thoại với tên và tọa độ mới. Kiểm tra vị trí có nhãn **Ước tính** trước khi bắt đầu. Nếu đã có phiên đang chạy, chọn kết quả trong ô này sẽ di chuyển ngay vị trí mô phỏng. Quay lại để hủy tìm kiếm và giữ vị trí cũ.

Thả ghim hoặc nhập tọa độ, mở **Giả lập GPS** rồi chọn phạm vi. Cả hai cách đều dùng được khi tắt **Buộc thực hiện các phép đo GNSS đầy đủ**.

- **Trong app** là lựa chọn mặc định. Chọn **Bắt đầu mô phỏng** để dùng ghim làm vị trí của bạn trong QUANGLN GPS. Không cần quyền GPS hoặc Tùy chọn nhà phát triển. Chấm xanh dương là vị trí mô phỏng. Chọn một điểm đến khác, bấm **Chỉ đường → Từ vị trí mô phỏng** hoặc tìm kiếm gần chấm xanh. Dùng **Đặt lại tại ghim** để chuyển điểm mô phỏng sang ghim mới. Vị trí của ứng dụng khác vẫn giữ nguyên.
- **Hệ thống** dành cho kiểm thử ứng dụng khác. Bật Vị trí rồi chọn QUANGLN GPS trong **Tùy chọn nhà phát triển → Chọn ứng dụng vị trí mô phỏng**. Android [yêu cầu quyền này](https://developer.android.com/reference/android/location/LocationManager#addTestProvider(java.lang.String,%20android.location.provider.ProviderProperties)) để phát GPS thử nghiệm. Chọn **Bắt đầu phát**. Ứng dụng nhận có thể nhận biết và từ chối vị trí mô phỏng.

Chọn **Cố định** hoặc **Theo bước chân**. Khi đi bộ, hướng đầu điện thoại theo chiều di chuyển, cầm gần nằm ngang và điều chỉnh độ dài bước. Thiết bị có thể hỏi quyền Hoạt động thể chất. Khi thiếu quyền hoặc cảm biến bước, ứng dụng thử dùng gia tốc kế. Quãng đường và hướng là ước tính, có thể tích lũy sai số. Dừng phiên từ thông báo hoặc hộp thoại trước khi đổi phạm vi.

Nút lớp bản đồ cho phép chọn 7 kiểu nền hoặc chế độ tự động theo giao diện hệ thống. Ảnh vệ tinh Sentinel-2 là ảnh lưu trữ năm 2016.

## Biên dịch từ mã nguồn

Cài JDK 17, Android SDK Platform 35 và Build Tools 35.0.0. Khai báo `ANDROID_HOME` hoặc đặt `sdk.dir` trong `local.properties`. Từ thư mục gốc trên Windows, chạy lệnh sau trong PowerShell.

```powershell
.\gradlew.bat assembleDebug
```

APK nằm tại `app/build/outputs/apk/debug/app-debug.apk`. Trên macOS hoặc Linux, dùng `./gradlew assembleDebug`.

Khóa ký nằm trên máy tác giả. APK tự biên dịch với khóa khác sẽ không cài đè được bản chính thức. Công cụ `publish-ota.ps1` kiểm tra chứng chỉ trước khi phát hành và đính kèm `CHANGELOG.md` cùng APK. Việc đẩy mã lên nhánh `main` không tự phát hành OTA.

## Dữ liệu và thư viện

Khi cần gợi ý trực tuyến, ứng dụng gửi từ khóa và mốc tìm kiếm làm tròn tới 0,001 độ đến Photon. [OSRM](https://routing.openstreetmap.de/) hoặc [Valhalla](https://valhalla.openstreetmap.de/) nhận hai đầu tuyến khi tính đường. Google Maps nhận hai đầu tuyến cho xe buýt, tọa độ đích khi mở lớp giao thông hoặc từ khóa khi bấm đối chiếu. [Overpass](https://overpass-api.de/) nhận tọa độ vùng cần tra cứu khi bật cảnh báo. Danh mục địa điểm và lớp làn đọc dữ liệu đi kèm APK. Khi theo dõi, vùng cảnh báo được tải lại sau khi di chuyển khoảng 650 m hoặc sau 3 phút. Các dịch vụ công cộng có thể giới hạn số lần truy vấn. Danh sách địa điểm đã lưu và lịch sử tìm kiếm nằm trên thiết bị.

Ứng dụng cần mạng để tải nền trực tuyến, tính tuyến qua máy chủ và tìm địa điểm ngoài dữ liệu đã lưu. Tìm kiếm dùng [Photon](https://photon.komoot.io/). Bản đồ dùng [OpenFreeMap](https://openfreemap.org/), [OpenStreetMap](https://www.openstreetmap.org/copyright), [OpenTopoMap](https://opentopomap.org/about), [Sentinel-2 cloudless của EOX](https://cloudless.eox.at/) và [dữ liệu độ cao Mapzen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Các tệp giấy phép của MapLibre GL JS, OpenLayers và ol-mapbox-style nằm trong [thư mục thư viện bản đồ](app/src/main/assets/map/vendor).

### Dữ liệu địa phương và giấy phép

Ba tệp `houses.json`, `places.json`, `signs.json` trong [assets/map](app/src/main/assets/map) là cơ sở dữ liệu phái sinh từ [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html), bản ngày 25/12/2026. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), phát hành theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Vùng trích xuất từ 106,51 đến 106,86 độ Đông và 10,64 đến 10,89 độ Bắc, bao gồm nội thành TP.HCM và một phần vùng lân cận. Số liệu là số bản ghi, có thể trùng hoặc thiếu địa điểm. Tọa độ lưu theo thứ tự kinh độ, vĩ độ nhân một triệu. Dấu `~` trước số biểu thị đầu hẻm.

Tệp [towers.json](app/src/main/assets/map/towers.json) là dữ liệu phái sinh từ cùng bản trích xuất Geofabrik, © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Có 2.437 bản ghi công trình hoặc phần công trình có tên trong tệp Việt Nam, lọc theo chiều cao từ 24 m hoặc ít nhất 8 tầng. Mỗi dòng lưu tên, kinh độ và vĩ độ nhân một triệu, chiều cao tính bằng mét và số tầng. Giá trị 0 biểu thị thiếu số liệu. Tên [Landmark 81](https://vincom.com.vn/vincom-center-landmark-81/gioi-thieu) được bổ sung cho bản ghi Vincom Center tương ứng. Khi căn khung hình, ứng dụng ước tính 3 m mỗi tầng nếu thiếu chiều cao.

Tệp [traffic.json](app/src/main/assets/map/traffic.json) là dữ liệu phái sinh từ [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html) ngày 25/12/2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Tệp có 152.266 bản ghi, trong đó có 10.999 điểm đại diện trường học, 11.280 điểm đèn tín hiệu, 47 camera tốc độ và 18 camera giao thông. Mỗi ô rộng 0,05 độ lưu loại, kinh độ và vĩ độ nhân một triệu cùng thông tin bổ sung nếu có. Dữ liệu lớp giao thông được đọc từ APK khi mở 4D hoặc 5D.

Thư mục [vn](app/src/main/assets/map/vn) là cơ sở dữ liệu phái sinh từ [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html) ngày 25/12/2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Tệp bắt đầu bằng `p` chứa 85.041 bản ghi địa điểm. Tệp bắt đầu bằng `r` chứa 96.290 phần hình học từ 69.477 đoạn đường OSM có dữ liệu làn. Một đường có thể gồm nhiều đoạn. Các tệp chia theo ô 0,5 độ và lập chỉ mục theo ô 0,02 độ. Tọa độ lưu bằng phần triệu độ, các đỉnh tiếp theo lưu chênh lệch so với đỉnh trước. Xem [số làn](https://wiki.openstreetmap.org/wiki/Key:lanes) và [hướng rẽ từng làn](https://wiki.openstreetmap.org/wiki/Key:turn:lanes). Chạy `python tools/build_vietnam.py vietnam-latest.osm.pbf` để tạo lại và `node tests/vietnam.test.js` để kiểm tra.

Để tạo lại dữ liệu với Python và gói `osmium==4.4.0`, tải tệp Vietnam OSM PBF từ Geofabrik rồi chạy `python tools/build_city.py vietnam-latest.osm.pbf`, `python tools/build_towers.py vietnam-latest.osm.pbf` và `python tools/build_traffic.py vietnam-latest.osm.pbf`. Kiểm tra bằng `node tests/city.test.js`, `node tests/roads.test.js`, `node tests/trips.test.js`, `node tests/relief.test.js`, `node tests/speed.test.js` và `node tests/traffic.test.js`. Khi dùng bản dữ liệu mới, cần kiểm tra lại các địa chỉ mẫu và cập nhật ngày trích xuất trong phần giới thiệu.

Các tệp `walk_*.json` gồm cổng và mạng đi bộ từ cùng trích xuất Việt Nam, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dựng bằng `python tools/build_walk.py vietnam-latest.osm.pbf`. Sau khi thay đổi dữ liệu, chạy `python tools/package_map.py` để tạo lại danh mục gói.
