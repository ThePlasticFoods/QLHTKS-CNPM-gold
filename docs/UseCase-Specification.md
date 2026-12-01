# Đặc tả Use Case: Dọn phòng / cập nhật trạng thái

## Thông tin chung

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-HK-01 |
| Tên | Dọn phòng / cập nhật trạng thái |
| Tác nhân chính | Nhân viên dọn phòng |
| Mục tiêu | Xem phòng cần xử lý, hoàn tất vệ sinh hoặc báo phòng cần bảo trì |
| Tiền điều kiện | Nhân viên đã đăng nhập và có quyền dọn phòng; hệ thống có danh sách phòng/công việc cần xử lý |
| Hậu điều kiện | Trạng thái phòng/công việc được cập nhật hoặc thông tin bảo trì được ghi nhận |
| Kích hoạt | Nhân viên mở danh sách phòng chờ dọn sau khi nhận ca hoặc được giao việc |

## Luồng chính: hoàn tất dọn phòng

1. Nhân viên mở mục **Xem phòng chờ dọn**.
2. Hệ thống hiển thị các phòng được giao cùng trạng thái hiện tại.
3. Nhân viên chọn một phòng và thực hiện vệ sinh, kiểm tra phòng.
4. Nhân viên chọn **Hoàn tất dọn phòng**.
5. Hệ thống kiểm tra quyền và trạng thái hiện tại của phòng.
6. Hệ thống cập nhật trạng thái phòng thành sẵn sàng/đã dọn theo quy ước của dự án.
7. Hệ thống thông báo cập nhật thành công và làm mới danh sách.

## Luồng thay thế và ngoại lệ

- **A1 – Không có phòng chờ dọn:** hệ thống hiển thị danh sách trống; nhân viên không thể hoàn tất phòng chưa được giao.
- **A2 – Phòng cần bảo trì:** nhân viên chọn **Báo phòng bảo trì**, nhập mô tả sự cố; hệ thống ghi nhận báo cáo và đánh dấu phòng cần xử lý.
- **E1 – Không đủ quyền:** hệ thống từ chối cập nhật và yêu cầu đăng nhập bằng vai trò nhân viên dọn phòng.
- **E2 – Trạng thái đã thay đổi:** nếu một nhân viên khác đã cập nhật phòng, hệ thống thông báo dữ liệu mới nhất và không ghi đè trạng thái cũ.
- **E3 – Lỗi lưu dữ liệu:** hệ thống báo cập nhật thất bại, giữ nguyên trạng thái hiện tại và cho phép thử lại.

## Quy tắc nghiệp vụ

1. Nhân viên dọn phòng chỉ xem/cập nhật công việc thuộc phạm vi được giao.
2. Chỉ đánh dấu hoàn tất sau khi đã vệ sinh và kiểm tra phòng.
3. Phòng có sự cố cần được báo bảo trì; không đánh dấu sẵn sàng cho khách trước khi xử lý theo quy trình.
4. Mọi cập nhật cần ghi nhận người thực hiện và thời điểm để có thể tra cứu.
5. Giao diện hiện tại có luồng mẫu “Cần dọn → Đang dọn → Hoàn tất”; dữ liệu chưa lưu qua backend.

## Đối chiếu với sơ đồ và giao diện

Sơ đồ gốc thể hiện ba chức năng của nhân viên dọn phòng: **Xem phòng chờ dọn**, **Hoàn tất dọn phòng**, và **Báo phòng bảo trì**. Giao diện mẫu nằm tại `../frontend/housekeeping.html`, logic tại `../frontend/js/housekeeping.js`. Danh sách phòng lấy từ `GET /rooms`; thao tác hoàn tất và báo bảo trì cập nhật `PATCH /rooms/:id/status` với trạng thái `AVAILABLE` hoặc `MAINTENANCE`.

Sơ đồ chi tiết cho đặc tả này: [UseCase-Don-phong.drawio](UseCase-Don-phong.drawio) và [UseCase-Don-phong.png](UseCase-Don-phong.png).
