# QUANGLN GPS

Ứng dụng Android để tìm địa điểm, xem tuyến đường, theo dõi cảnh báo giao thông và giả lập GPS. Tác giả **Lương Ngọc Quảng**.

[Tải APK đã phát hành](https://github.com/JackTeacher/QUANGLN-GPS/releases/latest) · [Lịch sử thay đổi](CHANGELOG.md)

## Phiên bản

| Phiên bản | Mã Android | Trạng thái |
| --- | --- | --- |
| 1.2.0 | 11 | Mã nguồn trên nhánh `main`, APK xem trước trên máy tác giả |
| 1.1.1 | 10 | Thông báo cập nhật tự động |
| [1.1.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.1.0) | 9 | Bản OTA có chỉ đường và cảnh báo |
| 1.0.2 | 8 | Bản đầu tiên công khai mã nguồn |
| 1.0.1 | 7 | APK xem trước trên máy tác giả |
| [1.0.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.0.0) | 6 | Bản OTA đầu tiên trên GitHub |

Nhánh `main` có thể có tính năng mới hơn APK công khai. Các bản trước 1.0.2 chưa có lịch sử mã nguồn trong kho này.

## Thông báo cập nhật từ bản 1.1.1

Ứng dụng kiểm tra GitHub Releases khi mở và theo lịch nền khoảng 6 giờ một lần khi có mạng. Android có thể lùi lịch để tiết kiệm pin. Chỉ thông tin phiên bản được kiểm tra tự động. Việc tải và cài APK cần bạn xác nhận.

Nếu cấp quyền thông báo, bạn sẽ nhận một thông báo im lặng cho mỗi phiên bản mới. Trên bản đồ cũng có nút cập nhật cạnh các danh mục tìm kiếm. Nhấn nút này để xem thay đổi, dung lượng và lựa chọn tải, nhắc lại trong lần kiểm tra sau 24 giờ hoặc bỏ qua phiên bản đó.

Mở **Thiết lập → Thông báo cập nhật** để đổi chế độ tự động và quản lý quyền Android. **Thiết lập → Kiểm tra cập nhật** vẫn hoạt động khi đã tắt tự động, hẹn nhắc lại hoặc bỏ qua một phiên bản.

## Tìm kiếm và chỉ đường từ bản 1.2.0

Gõ tên để xem gợi ý gần đến xa trong số kết quả tìm được. Khoảng cách là đường thẳng từ vị trí thật khi có quyền và định vị thành công. Nếu chưa định vị được hoặc đang giả lập, ứng dụng tính từ ghim. Dòng dưới ô tìm kiếm cho biết mốc đang dùng. Nhấn mũi tên cạnh kết quả để điền tên, nhấn tên để chọn điểm.

Chọn **Chỉ đường** rồi chọn phương tiện và điểm xuất phát. Ô tô, xe máy, xe đạp và đi bộ có tuyến trong ứng dụng. Xe buýt mở Google Maps để tra cứu phương tiện công cộng theo khu vực. Chạm vào số tuyến trên bản đồ để so sánh và đổi tuyến.

- **Cân bằng** ưu tiên quãng đường ngắn và thời gian đi. Với xe cơ giới, ứng dụng còn xét số bước chuyển hướng và độ trễ giao thông nếu có dữ liệu.
- **Ngắn nhất** chọn tuyến ít mét nhất trong các tuyến dịch vụ trả về.
- **Ít tắc** cân nhắc thời gian đi và độ trễ do giao thông. Nếu thiếu thông tin ùn tắc, ứng dụng chọn thời gian dự kiến ngắn nhất.
- **Tiết kiệm** ước tính tương đối từ độ dài, thời gian, số bước chuyển hướng và độ trễ nếu có. Mức tiêu thụ thực tế còn phụ thuộc vào xe và cách lái.

Hai lựa chọn cuối dành cho ô tô và xe máy. Để xét giao thông từng lần tính đường, nhập khóa [TomTom Routing API](https://docs.tomtom.com/routing-api/documentation/tomtom-maps/v1/calculate-route) tại **Thiết lập → Giao thông trực tiếp**. Khóa lưu trong vùng riêng của ứng dụng và có thể xóa tại đây. Chi phí tùy gói TomTom. Chất lượng và số tuyến tùy khu vực. Khi không có khóa hoặc truy vấn thất bại, ứng dụng ghi rõ chưa xét ùn tắc và dùng dữ liệu OpenStreetMap.

## Bản đồ và cảnh báo

1. Gõ tên hoặc địa chỉ vào thanh tìm kiếm, chọn một danh mục quanh ghim hoặc chạm lên bản đồ. Dùng biểu tượng đánh dấu để lưu một địa điểm.
2. Chọn **Chỉ đường**, sau đó chọn phương tiện và điểm xuất phát. **Các bước** hiển thị hướng dẫn từng chặng. **Dẫn đường** cập nhật theo vị trí thật khi ứng dụng đang mở.
3. Chọn **Cảnh báo** để kiểm tra khu vực gần ghim. **Khi di chuyển** dùng vị trí thật, có tùy chọn báo âm. Cảnh báo dựa trên khoảng cách đến các điểm quanh bạn, có thể gồm đường song song hoặc chiều ngược lại. Dữ liệu không thay thế biển báo thực tế.
4. **Phạt nguội** mở trang của Cục CSGT trong trình duyệt để tự tra cứu. Ứng dụng không lưu biển số hay tự nhận kết quả vi phạm.

Mục **Giả lập GPS** giữ hai chế độ trước đây. Hãy dừng giả lập trước khi định vị thật. Khi giả lập đang chạy, chọn địa điểm mới sẽ đổi cả vị trí giả lập. Chỉ cần bật tùy chọn nhà phát triển nếu dùng tính năng giả lập.

## Giả lập GPS trên bản OTA 1.0.0

1. Cài APK trên Android 8.0 trở lên. Trong **Tùy chọn nhà phát triển**, chọn **QUANGLN GPS** làm ứng dụng vị trí giả.
2. Chọn **Tìm vị trí**, chạm hoặc kéo ghim trên bản đồ, hoặc nhập tọa độ.
3. Chọn **Cố định** để giữ nguyên tọa độ hoặc **Theo bước chân** để mô phỏng di chuyển dựa trên cảm biến, hướng điện thoại và độ dài bước đã đặt.
4. Nhấn **Bắt đầu phát**. Kiểm tra cập nhật tại **Thiết lập → Kiểm tra cập nhật**.

Từ mã nguồn 1.0.2, nút lớp bản đồ cho phép chọn 7 kiểu nền. Dùng nút **2D** hoặc **3D** ở góc phải bản đồ. Chế độ 3D cần WebGL 2. Độ chi tiết của công trình tùy khu vực. Ảnh vệ tinh Sentinel-2 là ảnh lưu trữ năm 2016.

## Biên dịch từ mã nguồn

Cài JDK 17, Android SDK Platform 35 và Build Tools 35.0.0. Khai báo `ANDROID_HOME` hoặc đặt `sdk.dir` trong `local.properties`. Từ thư mục gốc trên Windows, chạy lệnh sau trong PowerShell.

```powershell
.\gradlew.bat assembleDebug
```

APK nằm tại `app/build/outputs/apk/debug/app-debug.apk`. Trên macOS hoặc Linux, dùng `./gradlew assembleDebug`.

Khóa ký nằm trên máy tác giả. APK tự biên dịch với khóa khác sẽ không cài đè được bản chính thức. Công cụ `publish-ota.ps1` kiểm tra chứng chỉ trước khi phát hành và đính kèm `CHANGELOG.md` cùng APK. Việc đẩy mã lên nhánh `main` không tự phát hành OTA.

## Dữ liệu và thư viện

Khi gõ, ứng dụng gửi từ khóa và mốc tìm kiếm làm tròn tới 0,001 độ đến Photon. [OSRM](https://routing.openstreetmap.de/) hoặc [Valhalla](https://valhalla.openstreetmap.de/) nhận hai đầu tuyến khi tính đường. Nếu có khóa, truy vấn ô tô và xe máy ưu tiên TomTom. Xe buýt gửi hai đầu tuyến tới Google Maps. [Overpass](https://overpass-api.de/) nhận tọa độ vùng cần tra cứu khi tìm quanh ghim hoặc bật cảnh báo. Khi theo dõi, vùng cảnh báo được tải lại sau khi di chuyển khoảng 650 m hoặc sau 3 phút. Các dịch vụ công cộng có thể giới hạn số lần truy vấn. Danh sách địa điểm đã lưu và lịch sử tìm kiếm nằm trên thiết bị.

Ứng dụng cần mạng để tải bản đồ và tìm địa điểm. Tìm kiếm dùng [Photon](https://photon.komoot.io/). Bản đồ dùng [OpenFreeMap](https://openfreemap.org/), [OpenStreetMap](https://www.openstreetmap.org/copyright), [OpenTopoMap](https://opentopomap.org/about), [Sentinel-2 cloudless của EOX](https://cloudless.eox.at/) và [dữ liệu độ cao Mapzen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Các tệp giấy phép của MapLibre GL JS, OpenLayers và ol-mapbox-style nằm trong [thư mục thư viện bản đồ](app/src/main/assets/map/vendor).
