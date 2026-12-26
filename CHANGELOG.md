# Lịch sử thay đổi QUANGLN GPS

Các phiên bản được xếp từ mới đến cũ. Mã Android (`versionCode`) dùng để xác định thứ tự cập nhật khi cài APK.
Bạn có thể đối chiếu các bản đã phát hành tại [GitHub Releases](https://github.com/JackTeacher/QUANGLN-GPS/releases).

## 1.0.2 — Mã Android 8

### Bản đồ 2D và 3D

- Bỏ VIETMAP và ô nhập khóa bản đồ. Ứng dụng xóa khóa VIETMAP đã lưu khi mở phiên bản này.
- Thêm bộ chọn với 7 kiểu nền gồm Đường phố, OpenStreetMap, Vệ tinh, Địa hình, Tươi sáng, Tối giản và Ban đêm.
- Chuyển giữa 2D và 3D bằng nút ở góc trên bên phải bản đồ. Khi đổi kiểu nền hoặc góc nhìn, tọa độ ghim vẫn giữ nguyên.
- Trong chế độ 3D, bạn có thể xoay, nghiêng bản đồ và xem các khối nhà ở nơi có dữ liệu. Nền Địa hình còn hiển thị độ cao địa hình.
- Ưu tiên tên tiếng Việt trên các lớp bản đồ có hỗ trợ. Ứng dụng ghi nhớ kiểu nền và chế độ xem khi mở lại.

Chế độ 3D cần WebGL 2. Máy không hỗ trợ vẫn dùng được bản đồ 2D. Nền Vệ tinh sử dụng ảnh Sentinel-2 lưu trữ từ năm 2016.

## 1.0.1 — Mã Android 7

- Thêm mục **Thiết lập → Thông tin ứng dụng** để xem tên, phiên bản và mô tả ứng dụng.
- Hiển thị tên tác giả **Lương Ngọc Quảng**.

## 1.0.0 — Mã Android 6

[Bản phát hành đầu tiên trên GitHub](https://github.com/JackTeacher/QUANGLN-GPS/releases/tag/v1.0.0) ngày 26/12/2026.

- Tìm địa điểm, chạm lên bản đồ, kéo thả ghim hoặc nhập tọa độ để chọn vị trí.
- Phát GPS giả lập theo hai chế độ **Cố định** và **Theo bước chân**.
- Hỗ trợ bản đồ OpenFreeMap và VIETMAP.
- Kiểm tra cập nhật OTA qua GitHub khi mở ứng dụng, cách lần kiểm tra thành công trước ít nhất 6 giờ. Có thể kiểm tra thủ công tại **Thiết lập → Kiểm tra cập nhật**.
