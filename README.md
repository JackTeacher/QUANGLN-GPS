# QUANGLN GPS

Ứng dụng Android giúp chọn vị trí trên bản đồ và phát GPS giả lập ở chế độ **Cố định** hoặc **Theo bước chân**. Tác giả **Lương Ngọc Quảng**.

[Tải APK đã phát hành](https://github.com/JackTeacher/QUANGLN-GPS/releases/latest) · [Lịch sử thay đổi](CHANGELOG.md)

## Phiên bản

| Phiên bản | Mã Android | Trạng thái khi công khai mã nguồn lần đầu |
| --- | --- | --- |
| 1.0.2 | 8 | Mã nguồn trên nhánh `main`, APK xem trước trên máy tác giả |
| 1.0.1 | 7 | APK xem trước trên máy tác giả |
| [1.0.0](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.0.0) | 6 | Bản OTA đầu tiên trên GitHub |

Nhánh `main` có thể có tính năng mới hơn APK công khai. Các bản trước 1.0.2 chưa có lịch sử mã nguồn trong kho này.

## Sử dụng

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

Ứng dụng cần mạng để tải bản đồ và tìm địa điểm. Tìm kiếm dùng [Photon](https://photon.komoot.io/). Bản đồ dùng [OpenFreeMap](https://openfreemap.org/), [OpenStreetMap](https://www.openstreetmap.org/copyright), [OpenTopoMap](https://opentopomap.org/about), [Sentinel-2 cloudless của EOX](https://cloudless.eox.at/) và [dữ liệu độ cao Mapzen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Các tệp giấy phép của MapLibre GL JS, OpenLayers và ol-mapbox-style nằm trong [thư mục thư viện bản đồ](app/src/main/assets/map/vendor).
