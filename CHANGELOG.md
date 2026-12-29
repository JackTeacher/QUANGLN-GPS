# Lịch sử thay đổi QUANGLN GPS

Các phiên bản được xếp từ mới đến cũ. Mã Android (`versionCode`) dùng để xác định thứ tự cập nhật khi cài APK.
Bạn có thể đối chiếu các bản đã phát hành tại [GitHub Releases](https://github.com/JackTeacher/QUANGLN-GPS/releases).

## 1.6.3 — Mã Android 27

- Tính đường ô tô và xe máy trên máy, hỗ trợ điểm dừng và tính lại tuyến. Dùng dữ liệu OpenStreetMap Việt Nam về chiều đi, quyền đi theo phương tiện và hạn chế rẽ. Tự thử khi mất mạng hoặc bật Tính đường trên máy trong Chỉ đường.
- Đối chiếu mã đường với tốc độ và các điểm cảnh báo đã liên kết. Ô tô có thêm gợi ý làn khi dữ liệu mũi tên theo chiều đi khớp với hình học tuyến. Không suy đoán làn xe đang chạy.
- Thêm giọng Việt trong APK cho hướng rẽ, khoảng cách và cảnh báo chính. Chọn Luôn dùng giọng có sẵn nếu Android thiếu giọng Việt. Có thể bật đọc thử khi mô phỏng.
- Tính tuyến ngoại tuyến đang thử nghiệm. Dữ liệu có thể thiếu đường, biển và lệnh cấm. Tuyến dài hoặc phức tạp có thể cần chia chặng. Chưa xét ùn tắc trực tiếp.

## 1.6.2 — Mã Android 26

- Thêm đi bộ ngoại tuyến tại trung tâm Hải Phòng, Huế, Nha Trang, Đà Lạt, Vũng Tàu, Cần Thơ, Buôn Ma Thuột và Biên Hòa. Hiển thị vùng của ghim và bổ sung gói đường đi bộ khi cập nhật khu vực.
- Tính đường bằng mảng cạnh theo chiều đi. Cho phép kết thúc ở cuối đường đi bộ một chiều, giữ tùy chọn tránh cầu thang và kiểm tra các điểm dừng.
- Giới hạn bộ nhớ đệm nền 2D, ngừng hoạt ảnh di chuyển khi màn hình bản đồ bị ẩn. Thêm tự giảm chi tiết khi kéo bản đồ 4D/5D bị chậm liên tục. Chế độ tiết kiệm pin giảm cả độ phân giải và hiệu ứng.
- Chỉ tính tuyến mới ngoại tuyến cho đi bộ trong cùng vùng hỗ trợ. Chưa đo thời lượng pin và nhiệt độ trên thiết bị thật.

## 1.6.1 — Mã Android 25

- Sắp thứ tự lời nhắc theo tốc độ, khoảng cách, lượt rẽ sắp đến và loại cảnh báo. Ưu tiên cảnh báo vượt tốc độ, hủy chỉ dẫn đã qua hoặc khi vị trí không còn tin cậy.
- Thêm nhắc sớm, chỉ dẫn ngắn, giảm lời nhắc phụ và tùy chọn âm báo vị trí đèn tín hiệu. Đọc gộp hai thao tác gần nhau khi đủ điều kiện.

## 1.6.0 — Mã Android 24

- Thêm Xe của tôi với hồ sơ ô tô, xe máy, định mức nhiên liệu, công-tơ-mét và mốc bảo dưỡng từng xe.
- Đổi xe khi lập tuyến, ước tính chi phí theo xe đang chọn. Ghi khoản đổ nhiên liệu, bảo dưỡng và chi khác, xem tổng tháng hoặc toàn bộ.
- Khi bật ghi hành trình thật, cộng quãng đường vào hồ sơ xe được chọn lúc bắt đầu chuyến.

## 1.5.9 — Mã Android 23

- Thêm 70.751 bản ghi số nhà từ OpenStreetMap Việt Nam, gồm 3.749 số dạng hẻm. Đối chiếu số có chữ, dấu gạch chéo và dạng “số 2A hẻm 18”.
- Ưu tiên cổng đã đánh dấu và lối trùng địa chỉ. Phân biệt tâm công trình, điểm số nhà và vị trí ước tính. Cho phép cập nhật gói địa chỉ riêng.

## 1.5.8 — Mã Android 22

- Thêm tìm kiếm **Việt Nam · trên máy** theo tên, danh mục và địa chỉ có sẵn. Hỗ trợ gõ không dấu, ưu tiên đúng cụm từ và sắp theo khoảng cách trong nhóm phù hợp nhất.
- Thêm **Chỗ đỗ xe** trong Đã lưu. Lưu GPS thật hoặc ghim, ghi số tầng và ô đỗ, đo lại khoảng cách, xem hướng và mở chỉ đường đi bộ.
- Thêm **Dữ liệu cá nhân** để xem dung lượng ước tính, tắt ghi địa điểm gần đây và xóa riêng từng nhóm sau khi xác nhận.
- GPX rút gọn chỉ giữ đoạn liên tục dài nhất ngoài vùng 200 m quanh hai đầu, tránh nối lại qua vị trí đã ẩn.
- Giữ tổng quãng đường bảo dưỡng khi nhật ký tự loại chuyến cũ sau mốc 20 chuyến. Thêm xác nhận trước khi đặt lại.

## 1.5.7 — Mã Android 21

- Kiểm tra vị trí từng lượt rẽ trên tuyến, lọc bước nhảy GPS và hạn chế báo đến đích từ đường bên cạnh. Khi tính lại, kiểm tra vị trí mới nhất để tránh ghép vào chặng xa hoặc bỏ qua điểm dừng.
- Đối chiếu số làn, hướng rẽ và thông tin làn hạn chế trên đoạn dẫn tới giao lộ. Ẩn gợi ý chọn làn khi dữ liệu không khớp, kể cả khi thu nhỏ hoặc kéo bản đồ.
- Bổ sung hình học của 45.772 đoạn đường OSM có thẻ tốc độ trên toàn Việt Nam. Tra cứu trên máy theo chiều đi và phương tiện. Giữ dữ liệu cục bộ khi kết quả trực tuyến thiếu đoạn đường.
- Xác định hướng tiếp cận cho 6.209 điểm cảnh báo. Lọc cảnh báo ngược chiều và hạn chế nhắc nhầm tại đường song hành. Dữ liệu có thể thiếu hoặc cũ. Luôn tuân thủ biển báo và vạch kẻ thực tế.

## 1.5.6 — Mã Android 20

- Thêm **Hành trình** với tuyến đã lưu, nhật ký tự chọn, thống kê, nhắc bảo dưỡng, nhập xuất GPX và điều khiển mô phỏng. Dữ liệu cá nhân được lưu trên máy.
- Chỉ đường qua tối đa 5 điểm dừng, tìm tiện ích dọc đường, so sánh đường vòng, tùy chọn hạn chế phí và cao tốc cho ô tô. Ước tính chi phí khi có định mức và giá nhiên liệu.
- Tùy chọn tính lại tuyến khi nhiều lần định vị xác nhận đi lệch, đọc hướng rẽ bằng giọng Việt và theo dõi khi rời màn hình. Các tùy chọn ghi, theo dõi nền và tính lại mặc định tắt.
- Dựng lại lớp làn, bổ sung thông tin cầu, hầm, hướng rẽ và điểm trường học. Hạn chế gợi ý khi thiếu dữ liệu. Chỉnh và lưu cổng riêng, xem trước giao lộ, cải thiện góc nhìn và nền tối.
- Nền 2D ngoại tuyến, tìm đường đi bộ thử nghiệm ở trung tâm TP.HCM, Hà Nội và Đà Nẵng. Cập nhật gói dữ liệu từ GitHub, kiểm tra SHA-256 và khôi phục lần trước. Chưa hỗ trợ tính tuyến xe mới khi mất mạng hoặc đo ùn tắc trực tiếp.

## 1.5.5 — Mã Android 19

- Tự hiện hộp thoại khi mở ứng dụng nếu GitHub có bản ổn định mới hơn. Xem phiên bản, dung lượng và thay đổi trong giao diện sáng hoặc tối, kể cả khi chưa cấp quyền thông báo Android.
- Kiểm tra khi mở cách nhau ít nhất 5 phút và giữ lịch nền khoảng 6 giờ. Dùng lại thông tin bản mới đã lưu nếu vừa kiểm tra hoặc không kết nối được GitHub.
- Tạm ẩn hộp thoại tự động khi đang theo dõi GPS liên tục hoặc phát vị trí mô phỏng. Giữ lựa chọn tắt tự động, nhắc sau 24 giờ và bỏ qua từng phiên bản. Chỉ tải APK khi người dùng chọn tải.

## 1.5.4 — Mã Android 18

- Theo dõi tiến độ giữa các lần định vị để hạn chế nhảy chặng ở đường vòng, giao lộ lặp lại và đoạn đi trùng. Khi không phân biệt được nhánh hoặc phát hiện di chuyển ngược hướng tuyến, ứng dụng đề nghị tính lại.
- Đối chiếu điểm rẽ với hình tuyến. Bỏ hướng mặc định sang phải khi dữ liệu chỗ phân nhánh thiếu hướng.
- Với ô tô, có thể tô sáng các làn phù hợp trước lượt rẽ khi OSRM cung cấp dữ liệu, GPS đủ rõ và thông tin làn trên máy khớp. Ẩn gợi ý khi có nhiều đoạn song song cùng khớp hoặc dữ liệu mâu thuẫn.
- Báo nếu đầu hoặc cuối tuyến cách điểm chọn hơn 30 m, bỏ phương án lệch quá 300 m. Giữ lại các tuyến khác hình dạng dù trùng quãng đường và thời gian.

## 1.5.3 — Mã Android 17

- Bổ sung 38 loại địa điểm thuộc bốn nhóm ăn uống, hoạt động, mua sắm và dịch vụ. Chọn **Danh mục** để xem các điểm gần tâm bản đồ, ghim hoặc vị trí mô phỏng theo khoảng cách thẳng.
- Tra cứu trên thiết bị với 85.041 bản ghi địa điểm từ OpenStreetMap Việt Nam. Lọc theo loại, chạm biểu tượng để chọn và mở rộng bán kính tìm từ 5 lên 25 km.
- Bổ sung sơ đồ làn cho 69.467 đoạn đường có thông tin số làn. Phóng gần rồi chạm đường để xem chi tiết. Khi đi ô tô hoặc xe máy, ứng dụng hiển thị thông tin làn nếu xác định được đoạn đường phù hợp. Vạch làn chỉ có tính minh họa.
- Khi dẫn đường và xem thử, vị trí di chuyển có biểu tượng ô tô, xe máy, xe đạp hoặc người đi bộ theo lựa chọn. Hướng di chuyển cập nhật theo tuyến và vị trí.

## 1.5.2 — Mã Android 16

- Vào **Giả lập GPS → Tìm vị trí mô phỏng** để tìm theo tên hoặc địa chỉ. Chọn kết quả để cập nhật ghim và tọa độ, kể cả khi đang mô phỏng. Địa chỉ nội suy có nhãn **Ước tính**.
- Thêm nút **Giao thông** ở 4D và 5D với bảy nhóm có thể bật tắt riêng. Chạm biểu tượng để xem thông tin hoặc tìm các điểm gần tâm bản đồ.
- Bổ sung 141.266 bản ghi từ OpenStreetMap Việt Nam. Phân biệt vị trí biển tốc độ với giới hạn ghi trên đoạn đường. Biểu tượng đèn và camera chỉ thể hiện dữ liệu bản đồ, không cung cấp tín hiệu hoặc hình ảnh trực tiếp.
- Sửa lỗi bản đồ vẫn sáng khi Android chuyển sang chế độ tối. Ứng dụng nhớ nền đã chọn để khôi phục khi trở về chế độ sáng.
- Đổi biểu tượng ứng dụng và hình trong phần giới thiệu sang ghim định vị có chữ **LNQ**, viết tắt tên tác giả Lương Ngọc Quảng.

## 1.5.1 — Mã Android 15

### Mô phỏng vị trí trong QUANGLN GPS

- Thêm phạm vi **Trong app** mặc định cho cả **Cố định** và **Theo bước chân**. Không cần bật Tùy chọn nhà phát triển, chọn ứng dụng vị trí mô phỏng hoặc bật đo GNSS đầy đủ.
- Chấm xanh dương biểu thị vị trí mô phỏng độc lập với ghim đích. Có thể tìm quanh vị trí này, tính tuyến và xem hướng dẫn có nhãn **Mô phỏng**. Chọn **Đặt lại tại ghim** để đổi vị trí mô phỏng.
- Phạm vi **Hệ thống** vẫn yêu cầu chọn QUANGLN GPS làm ứng dụng vị trí mô phỏng theo quy định của Android. Có thể để tắt đo GNSS đầy đủ.
- Hiển thị phạm vi đang chạy trong ứng dụng và trên thông báo. Dừng phiên trước khi chuyển phạm vi.

## 1.5.0 — Mã Android 14

### Khám phá địa hình và công trình

- **4D** kết hợp địa hình Mapzen, bóng địa hình, ánh sáng và khối công trình. Chọn **Toàn cảnh** để nhìn các sườn núi hoặc **Cận cảnh** để trở về khu vực quanh ghim.
- **5D** thêm góc nhìn thấp, mái và mặt tiền mô phỏng cho nhà cao từ 12 m theo mô hình. Nút **Xoay 360°** xoay một vòng quanh ghim. Chạm để dừng.
- Có thể mở toàn màn hình, ghi nhớ chế độ xem và tự lùi camera gần các cao ốc trong dữ liệu trên máy. Khi xem tuyến, ứng dụng giảm hiệu ứng để dễ đọc đường.
- Bổ sung 2.437 bản ghi cao ốc có tên ở Việt Nam vào tìm kiếm và bản đồ. Chiều cao hoặc số tầng được hiển thị khi có trong dữ liệu. Có thể tìm **Landmark 81**.
- Thêm tùy chọn số nhà, địa điểm, lối đi nhỏ và khối công trình. Chạm nhãn địa điểm hoặc số nhà để đặt ghim. Sửa lỗi mất mặt bằng nhà khi phóng gần trên nền Liberty 2D.

4D và 5D là tên chế độ trong QUANGLN GPS. Mô hình phụ thuộc dữ liệu OpenStreetMap, địa hình được phóng đại theo chiều đứng 1,25 lần. Bóng, cửa sổ và màu vật liệu mang tính minh họa. Các chế độ phối cảnh cần WebGL 2. Không cần nhập khóa API.

## 1.4.0 — Mã Android 13

### Dẫn đường và giao diện

- Hiển thị **Tới sau 5 phút** theo thời gian dự kiến, kèm thanh tiến độ hành trình. Nhãn **Mô phỏng** nằm riêng trên bản đồ khi xem thử.
- Giao diện sáng tối theo hệ thống Android. Thêm lớp bản đồ **Tự động** để chuyển giữa Liberty và Dark. Có thể giữ lớp bản đồ chọn thủ công.

### Cảnh báo vượt tốc độ

- Khi có số đo GPS tin cậy và giới hạn tham khảo, ứng dụng tô đỏ tốc độ và cho biết đang vượt bao nhiêu km/h.
- Chọn giọng Việt ngoại tuyến, tiếng bíp hoặc im lặng. Có nút nghe thử trong **Thiết lập → Cảnh báo tốc độ**. Nếu thiếu giọng Việt, ứng dụng dùng tiếng bíp.
- Nhắc lại sau 20 giây nếu vẫn vượt tốc độ. Dừng đọc khi về mức cho phép, mất tín hiệu hoặc dừng theo dõi. Không phát cảnh báo vượt tốc độ khi xem thử tuyến.

## 1.3.0 — Mã Android 12

### Tra cứu miễn phí và dữ liệu TP.HCM

- Bỏ TomTom và ô nhập khóa. Dùng các dịch vụ cộng đồng không cần tài khoản. Có thể mở lớp giao thông của Google Maps, thời gian trong ứng dụng chưa xét kẹt xe.
- Bổ sung dữ liệu trên máy cho vùng nội thành TP.HCM từ OpenStreetMap, gồm 24.027 bản ghi số nhà, 12.245 mốc đầu hẻm và 20.590 địa điểm.
- Tìm theo số nhà có dấu hoặc không dấu. Khi thiếu tọa độ chính xác, ứng dụng có thể ước tính từ các mốc cùng bên đường và đánh dấu kết quả để kiểm tra lại.

### Dẫn đường và cảnh báo

- Hiển thị mũi tên, khoảng cách đến lượt rẽ, bước kế tiếp, thời gian còn lại và giờ tới dự kiến. Chuyển động mượt hơn, cho phép kéo bản đồ và bấm định vị để trở về.
- Thêm **Các bước → Xem thử dẫn đường**. Chế độ này chỉ di chuyển chỉ báo trên bản đồ.
- Lọc biển báo và đèn theo đoạn tuyến phía trước. Báo sớm khi sắp tới đoạn có giới hạn tốc độ khác, có nút bật tắt âm báo. Khi thiếu dữ liệu, ứng dụng ghi rõ chưa biết giới hạn.
- Bổ sung dữ liệu dự phòng trên máy cho khu vực nội thành TP.HCM, gồm 5.242 đoạn có thông tin tốc độ và 2.742 điểm giao thông. Dữ liệu tham khảo có thể thiếu hoặc cũ.

## 1.2.0 — Mã Android 11

### Tìm địa điểm gần nhất

- Gợi ý khi gõ, kể cả từ ký tự đầu tiên. Hiện tên, địa chỉ hoặc tọa độ và khoảng cách đường thẳng theo thứ tự gần đến xa.
- Dùng vị trí thật khi định vị được hoặc lấy ghim làm mốc. Có thể đổi mốc ngay trong ô tìm kiếm.
- Kết hợp địa điểm đã lưu, lịch sử, dữ liệu bản đồ đã tải và Photon. Loại kết quả trùng và bỏ qua phản hồi cũ khi gõ nhanh.

### Chỉ đường theo phương tiện

- Tính tuyến cho ô tô, xe máy, xe đạp và đi bộ. Chọn xe buýt để mở hai đầu tuyến trong Google Maps.
- So sánh độ dài, thời gian và số bước chuyển hướng. Ghi nhớ phương tiện và ưu tiên đã chọn.
- Ô tô và xe máy có bốn lựa chọn gồm Cân bằng, Ngắn nhất, Ít tắc và Tiết kiệm. Mức tiết kiệm là ước tính tương đối giữa các tuyến.
- Có thể thêm khóa TomTom Routing API riêng để xét giao thông lúc tính tuyến. Nếu thiếu dữ liệu, ứng dụng ghi rõ và dùng thời gian dự kiến.

## 1.1.1 — Mã Android 10

### Thông báo cập nhật

- Khi có mạng, ứng dụng kiểm tra bản phát hành chính thức trên GitHub khoảng 6 giờ một lần, kể cả khi không mở ứng dụng. Android có thể trì hoãn tác vụ nền.
- Mỗi bản mới có một thông báo im lặng và nút cập nhật trên bản đồ. Nếu không cấp quyền thông báo, bạn vẫn thấy nút này trong ứng dụng.
- Chạm để xem phiên bản, dung lượng APK và nội dung thay đổi. Chọn **Tải bản cập nhật**, **Nhắc sau 24 giờ** hoặc **Bỏ qua bản này**. Bản mới hơn vẫn được thông báo.
- Vào **Thiết lập → Thông báo cập nhật** để bật, tắt kiểm tra tự động hoặc quản lý quyền thông báo. Bạn vẫn có thể kiểm tra thủ công bất cứ lúc nào.
- Ứng dụng chỉ tải APK khi bạn chọn tải. Android yêu cầu xác nhận trước khi cài.

## 1.1.0 — Mã Android 9

### Tìm địa điểm và chỉ đường

- Dùng bản đồ toàn màn hình với thanh tìm kiếm và các lối tắt đến quán cà phê, quán ăn, trạm xăng, bãi đỗ xe và bệnh viện trong bán kính 1,5 km quanh ghim.
- Lưu, đặt tên địa điểm và xem lại tối đa 8 địa điểm đã chọn gần đây trên máy.
- Tính tuyến ô tô hoặc đi bộ bằng OSRM. Chọn điểm đi trên bản đồ, tìm theo tên hoặc dùng GPS thật. Xem đường đi, quãng đường, thời gian ước tính và danh sách từng bước rẽ.
- Trong lúc dẫn đường, xem bước rẽ kế tiếp và quãng đường còn lại. Nếu lệch tuyến, có thể tính lại từ vị trí hiện tại.

### Cảnh báo và GPS

- Xem biển báo, đèn tín hiệu, điểm giám sát tốc độ và giới hạn tốc độ được ghi nhận trên OpenStreetMap trong bán kính 1,2 km. Dữ liệu cộng đồng có thể thiếu hoặc cũ.
- Hiển thị tốc độ khi điện thoại cung cấp phép đo phù hợp. Có thể bật âm báo khi gần điểm giám sát hoặc vượt mức tham khảo trên đường gần nhất. Luôn tuân theo biển báo thực tế.
- Mục **Phạt nguội** mở [trang tra cứu của Cục CSGT](https://csgt.bocongan.gov.vn/tra-cuu-phat-nguoi). Người dùng tự nhập thông tin trên trang này. Ứng dụng không tự kiểm tra vi phạm.
- Chuyển hai chế độ giả lập vào mục **Giả lập GPS**. Định vị thật cần quyền vị trí chính xác, dừng khi rời màn hình ứng dụng và từ chối vị trí giả lập.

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
