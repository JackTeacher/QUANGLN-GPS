# QUANGLN GPS · Đánh giá bản 1.5.8

**Mốc so sánh** [1.5.7](https://github.com/JackTeacher/QUANGLN-GPS/tree/v1.5.7) · **Phạm vi** mã nguồn, dữ liệu đi kèm APK, thử nghiệm bằng GPS mô phỏng và giao diện trình duyệt.

## Kết luận

QUANGLN GPS phù hợp nhất để tra cứu địa điểm, chuẩn bị hành trình, xem lại tuyến và mô phỏng. Với dẫn đường xe cơ giới, hai điểm yếu lớn nhất là độ đầy đủ của dữ liệu theo chiều xe và khả năng tính lại tuyến khi mất mạng. Nên ưu tiên đo chất lượng trên cùng một tập tình huống ở nhiều tỉnh trước khi tăng số lượng cảnh báo.

Bản 1.5.8 tập trung vào các thao tác trước và sau chuyến đi. Không bổ sung quyền Android, dịch vụ trả phí hay tài khoản. Chưa đo độ chính xác ngoài thực địa, độ trễ trên máy Android phổ thông, pin hoặc mức sử dụng RAM khi chạy dài.

## 1. Các tình huống đã cải thiện

| Tình huống | Điểm yếu ở bản trước | Thay đổi và giới hạn |
|---|---|---|
| Tìm địa điểm xa khi mất mạng | Tìm theo tên chỉ nạp danh mục gần mốc trong 3 km, kèm nguồn địa chỉ riêng và dữ liệu đang hiển thị | **Việt Nam · trên máy** đọc 178 ô địa điểm theo nhóm. Gõ không dấu, ưu tiên cụm từ rồi xếp theo khoảng cách đường thẳng. Tối đa 30 kết quả. Tìm lần đầu có thể chậm hơn lần tiếp theo. |
| Tìm đúng tên | Khớp chuỗi con có thể đưa Bệnh viện Chợ Rẫy vào kết quả “cho ben thanh” | Tìm toàn quốc ưu tiên ranh giới từ và cụm từ liền nhau. Thử từ TP.HCM, Chợ Bến Thành tại Công trường Quách Thị Trang đứng đầu. Hai cơ sở trùng tên có thể là hai nơi khác nhau. |
| Quay lại bãi xe | Phải tự lưu như một địa điểm thông thường | GPS thật một lần hoặc ghim thủ công, lưu một chỗ và ghi tầng, ô đỗ. Hướng Bắc địa lý tính từ hai tọa độ. Ẩn hướng khi khoảng cách nhỏ hơn hoặc bằng vùng sai số ước tính. Không định vị tầng hầm. |
| Kiểm soát thông tin đã lưu | Lịch sử, chuyến, tuyến và ghi chú nằm ở nhiều màn hình | Xem số lượng và dung lượng JSON của sáu nhóm, tắt lưu mục gần đây, xóa nhóm sau xác nhận. Các tệp xuất, gói bản đồ, ghim cuối và bản sao trong nhóm khác còn nguyên. |
| Xuất GPX qua gần nhà lần thứ hai | Bỏ điểm gần hai đầu có thể nối lại thành đoạn thẳng xuyên qua vùng vừa ẩn | Chọn đoạn liên tục dài nhất ngoài vùng 200 m, kiểm tra cả đoạn nối giữa hai mẫu GPS. Chuyến vòng có thể bị cắt nhiều. Vẫn có thể suy ra nơi ở từ phần còn lại. |

## 2. Độ đầy đủ dữ liệu Việt Nam

Dữ liệu nền OpenStreetMap từ bản trích xuất Geofabrik ngày 25/12/2026 theo [nguồn và giấy phép trong README](../README.md). Đếm lại bằng [audit_map.py](../tools/audit_map.py) trên các tệp đi kèm. Mỗi dòng trong bảng có đơn vị riêng.

| Chỉ số | Kết quả | Ý nghĩa |
|---|---:|---|
| Địa điểm có tên | 65.772 / 85.041 (77,34%) | Điểm không tên có thể tìm qua danh mục. |
| Địa điểm có trường địa chỉ | 24.660 / 85.041 (29,00%) | Có thể chỉ gồm tên đường hoặc thành phố. Không suy ra có đủ số nhà. |
| Phần đường có ít nhất một số làn theo chiều | 49.855 / 96.290 (51,78%) | Phần còn lại có thể chỉ biết tổng số làn. |
| Phần đường có dữ liệu mũi tên | 2.027 / 96.290 (2,11%) | Còn phải khớp chiều đi, hướng rẽ, tuyến và GPS mới gợi ý. |
| Phần đường có cờ hạn chế | 12.636 | Gồm điều kiện lưu thông hoặc mô tả làn chưa rõ. Không đồng nghĩa đường bị cấm. |
| Đường OSM có thẻ tốc độ | 45.772 | Có 32 đường ghi riêng theo chiều và 1.268 đường ghi riêng cho ô tô hoặc xe máy. Các nhóm có thể giao nhau. |
| Bản ghi giao thông | 152.266 | Gồm 11.280 điểm đèn tín hiệu, 47 điểm camera tốc độ và 18 camera giao thông. Không có dữ liệu pha đèn trực tiếp. |
| Điểm có hướng tiếp cận đã tính | 6.209 | Có thể lọc theo hướng khi đủ thông tin. Những điểm còn lại gồm cả đối tượng không cần hướng. |
| Tệp dữ liệu đúng kích thước và SHA-256 trong danh mục | 484 / 484 | Xác nhận dữ liệu đóng gói nhất quán. Vị trí thực tế vẫn cần kiểm chứng. |

Một đường OSM có thể chia thành nhiều phần. Các tỷ lệ trên không đo phần trăm đường Việt Nam được bao phủ, chiều dài đường hay tỷ lệ chỉ dẫn chính xác. Với [10 điểm thử](../tests/accuracy.test.js), cả 10 có dữ liệu làn trong phạm vi kiểm tra, 9 có ít nhất một đoạn khớp tốc độ. Điểm thử ở Buôn Ma Thuột thiếu giới hạn trong bán kính 1,2 km. Không suy rộng kết quả này cho cả thành phố.

## 3. Đánh giá theo chức năng và ưu tiên

| Phạm vi | Kết quả kiểm tra | Việc cần làm tiếp |
|---|---|---|
| Tìm kiếm | Tìm “hoan kiem” từ TP.HCM được kết quả ở Hà Nội. Đã thử “benh vien nhan dan 115” và “cho ben thanh”. Chế độ trên máy không truy vấn Photon. | Xây bộ địa chỉ có số nhà, hẻm, cổng, tên cũ và tên mới. Đếm số trường hợp đúng trong 5 kết quả đầu và khoảng cách đến cổng. |
| Tính tuyến | [Trips](../app/src/main/assets/map/trips.js) xếp hạng các phương án nhà cung cấp trả về. Tiêu chí nhanh dùng thời gian dự kiến. Tiết kiệm dùng quãng đường, thời gian và lượt rẽ. | Chưa có đo ùn tắc trực tiếp hay nhiên liệu thực. Đối chiếu từng phương tiện trên cùng cặp điểm, cùng khung giờ. Theo dõi cả sai điểm đón và đường cấm. |
| Làn và cảnh báo | Kiểm tra hướng, nhánh, GPS yếu, đoạn song song, tầng cầu và giao lộ. Chỉ tô làn phù hợp khi có đủ dữ kiện cho ô tô. | Ưu tiên ghi nhận cả cảnh báo sai lẫn cảnh báo bị bỏ qua. Tách thống kê theo hướng. Không dùng GPS điện thoại để kết luận xe đang ở làn nào. |
| Nền bản đồ và 4D/5D | Có góc nhìn nghiêng, địa hình, công trình và chế độ giảm hiệu ứng. Chế độ ngoại tuyến dùng nền 2D giản lược. | Đo tốc độ vẽ và nhiệt độ trên máy yếu trước khi tăng chi tiết. Không suy ra cao độ làn xe từ mô hình công trình. |
| Mất mạng | Dùng được danh mục, điểm đã lưu và tuyến đã lưu. Tính tuyến mới ngoại tuyến chỉ hỗ trợ đi bộ thử nghiệm ở ba vùng trung tâm. | Thử một vùng nhỏ cho xe cơ giới, kiểm tra đường một chiều và hạn chế rẽ trước khi mở rộng. Hiển thị rõ chặng thiếu mạng đường. |
| Giả lập và GPS | Có chế độ trong app và chế độ vị trí mô phỏng của hệ thống. Đã thử chặn dùng vị trí mô phỏng để lưu GPS thật tại bãi xe. | Thử mất tín hiệu, quay đầu, hầm, khóa màn hình và đổi ứng dụng trên máy thật. Hiệu chuẩn bước đi cho từng người. |
| Giọng nói và chạy nền | Có lựa chọn giọng Việt, tiếng bíp và im lặng. [DeviceLocation](../app/src/main/java/vn/toado/app/DeviceLocation.java) yêu cầu cập nhật khoảng 1 giây khi hoạt động. Có nút dừng từ thông báo. | Kiểm tra trùng lời nhắc tại hai lượt rẽ sát nhau, Bluetooth và giọng Việt chưa cài. Đo hao pin khi màn hình bật, tắt và khi mô phỏng. |
| Nhật ký và bảo dưỡng | Ghi chuyến là tùy chọn. 1.5.7 mất số km khi các chuyến cũ tự bị loại. Từ 1.5.8, giữ tổng số mét xe máy và ô tô khi nhật ký vượt 20 chuyến, không giữ thêm tọa độ cũ. Đã thử chuỗi 38 chuyến. | Không khôi phục được chuyến đã mất trước nâng cấp. Xóa toàn bộ nhật ký sẽ xóa tổng. Nên hỗ trợ công-tơ-mét và phân biệt từng xe. |
| Quyền riêng tư | Có kiểm soát lịch sử cục bộ. Tính tuyến trực tuyến còn gửi tọa độ. Dữ liệu lưu trong WebView không phải kho mã hóa riêng. | Tách tùy chọn ghi nhớ ghim cuối. Thêm bản xem trước vùng bị ẩn trước khi xuất GPX. Chỉ dùng dữ liệu thử nghiệm trong báo cáo công khai. |
| OTA và gói dữ liệu | Có kiểm tra mã phiên bản, chữ ký APK, mã băm và khôi phục gói bản đồ. Gói dữ liệu cập nhật theo danh mục trên nhánh main. | Kiểm tra khi mạng ngắt giữa chừng, thiếu dung lượng, bản APK cũ tải gói mới và cập nhật khi đang dẫn đường. |

## 4. Kế hoạch kiểm chứng trước khi mở rộng

1. **Ưu tiên cao nhất — tuyến và cảnh báo.** Lập tập tình huống có hướng vào, hướng ra, phương tiện và thời điểm xác minh. Chọn đường song hành, hầm, cầu vượt, ngã rẽ gần nhau, đường một chiều và điểm đổi tốc độ. Dùng người đi cùng ghi nhận hoặc đối chiếu sau khi kết thúc. Báo cáo số lượt đúng, sai, thiếu và không đủ dữ liệu riêng biệt.
2. **Tìm kiếm và tìm xe.** Đo thời gian từ khi nhập xong đến khi có kết quả ở lần mở đầu và lần kế tiếp. Ghi trung vị và phân vị 95 trên ít nhất hai cấu hình máy. Kiểm tra cả tình huống GPS trong hầm, ghim lưu thủ công và từ chối cấp quyền.
3. **Độ bền.** Thử cùng hành trình 30 phút ở nền 2D, 5D và chế độ tiết kiệm pin. Ghi mức pin đầu cuối, RAM cao nhất, số lần ngừng định vị, thời gian phục hồi và độ trễ giọng nói. Lặp lại cùng độ sáng và cấu hình kết nối.
4. **Phạm vi phát triển kế tiếp.** Ưu tiên quản lý bảo dưỡng riêng từng xe và tìm cổng đã xác minh trước khi đầu tư định tuyến xe toàn quốc ngoại tuyến. Chỉ cân nhắc thông tin ùn tắc trực tiếp khi có nguồn phù hợp với mục tiêu miễn phí và không nhập khóa.

## 5. Tái kiểm tra

- Chạy `python tools/audit_map.py` để đếm dữ liệu, `node tests/accuracy.test.js` để kiểm tra đối chiếu đường và `node tests/personal.test.js` để kiểm tra tiện ích cá nhân.
- [Kiểm thử giao diện](../tests/personal.smoke.js) dùng Playwright Core và Chrome với cầu nối Android mô phỏng, chặn yêu cầu HTTPS ra ngoài. Đặt `CHROME_PATH` tới tệp thực thi và `PLAYWRIGHT_DIR` tới thư mục playwright-core nếu chưa có gói trong Node. Chạy `node tests/personal.smoke.js`.
- Hai kích thước kiểm tra là 384 × 790 và 335 × 660. Chrome mô phỏng không thay thế thử nghiệm Android WebView, cảm biến, loa hoặc pin trên thiết bị.
