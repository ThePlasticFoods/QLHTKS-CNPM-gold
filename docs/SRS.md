# Đặc tả Yêu cầu Phần mềm (SRS) — Hệ thống Web Quản lý Khách sạn (`QLHTKS-CNPM`)

**Học phần:** Công nghệ Phần mềm (`CSE1531`) — **Nhóm 1**  
**Người lập:** Nguyễn Việt Cường (Product Owner / BA Lead)

---

## 1. Tổng quan & Phương pháp phát triển
- **Mục tiêu:** Xây dựng hệ thống Web quản lý khách sạn hợp nhất quy trình đặt phòng trực tuyến cho Khách hàng và nghiệp vụ vận hành nội bộ cho Lễ tân, Nhân viên dọn phòng, Quản trị viên.
- **Quy trình phát triển:** Áp dụng **Agile / Scrum** gồm 4 Sprint × 2 tuần (8 tuần), quản lý mã nguồn trên GitHub (`main` / `dev` / `dev-<thanh-vien>`).
- **Đối tượng sử dụng (4 Actor):**
  1. **Khách hàng (`CUSTOMER`):** Tìm kiếm phòng trống, đặt phòng trực tuyến, xem lịch sử & hủy đơn.
  2. **Lễ tân (`RECEPTIONIST`):** Xem sơ đồ phòng theo tầng, xác nhận đơn online / tạo đơn tại quầy, Check-in (gán phòng), ghi nhận dịch vụ phát sinh, lập hóa đơn & thanh toán, Check-out.
  3. **Nhân viên dọn phòng (`HOUSEKEEPING`):** Theo dõi danh sách phòng chờ dọn sau Check-out (`CLEANING`), cập nhật phòng sạch (`AVAILABLE`) hoặc báo bảo trì (`MAINTENANCE`).
  4. **Quản trị viên (`ADMIN`):** Duyệt/từ chối tài khoản nhân viên mới (`PENDING`), quản lý danh mục Loại phòng / Phòng / Dịch vụ, xem báo cáo doanh thu.

---

## 2. Kết quả Thu thập Yêu cầu (Phần C1)

Nhóm áp dụng **02 kỹ thuật** thu thập yêu cầu:
1. **Quan sát (Observation):** Khảo sát 4 nền tảng thực tế gồm **Booking.com**, **Agoda** (luồng tìm kiếm & đặt phòng trực tuyến) và **KiotViet Hotel**, **ezCloud** (luồng sơ đồ phòng màu theo tầng, check-in/out, vòng đời dọn phòng).
2. **Phỏng vấn nhanh (Semi-structured Interview):** Phỏng vấn lễ tân & khách hàng qua 7 câu hỏi trọng tâm, rút ra các vấn đề cốt lõi: dễ trùng phòng khi ghi tay, thiếu đồng bộ trạng thái dọn phòng, và dễ sai sót khi cộng tiền phòng + dịch vụ phát sinh.

---

## 3. Danh sách Yêu cầu Chức năng (Phần C2)

| Mã | Tên chức năng | Mô tả chi tiết | Tác nhân | Ưu tiên |
| :-: | :--- | :--- | :--- | :-: |
| `CN01` | Đăng ký tài khoản | Khách hàng đăng ký kích hoạt ngay (`ACTIVE`); Nhân viên đăng ký ở trạng thái chờ duyệt (`PENDING`) | Khách hàng, Nhân viên | Cao |
| `CN02` | Đăng nhập & Phân quyền | Đăng nhập bằng email/mật khẩu (bcrypt + JWT), chặn tài khoản `PENDING`/`REJECTED`, điều hướng đúng giao diện theo `role` | Tất cả | Cao |
| `CN03` | Duyệt quyền nhân viên | Admin xem danh sách nhân viên theo trạng thái và phê duyệt (`ACTIVE`) hoặc từ chối (`REJECTED`) | Admin | Cao |
| `CN04` | Tra cứu phòng trống | Tìm kiếm loại phòng còn trống theo khoảng ngày `[check_in, check_out)` và số khách, tự động trừ số phòng đang có đơn trùng ngày hoặc đang bảo trì | Khách vãng lai, Khách hàng | Cao |
| `CN05` | Đặt phòng trực tuyến | Khách hàng đã đăng nhập tạo đơn đặt phòng theo loại phòng (trạng thái `PENDING`), hệ thống kiểm tra chống trùng lịch trong transaction | Khách hàng | Cao |
| `CN06` | Xem lịch sử & Hủy đơn | Khách xem danh sách đơn, chi tiết hóa đơn (nếu đã nhận/trả phòng) và hủy đơn khi còn ở trạng thái `PENDING`/`CONFIRMED` | Khách hàng | Trung bình |
| `CN07` | Sơ đồ trạng thái phòng | Hiển thị lưới phòng theo tầng với 4 màu trạng thái (`AVAILABLE`, `OCCUPIED`, `CLEANING`, `MAINTENANCE`) và thông tin khách đang ở | Lễ tân | Cao |
| `CN08` | Xác nhận & Tạo đơn tại quầy | Lễ tân xác nhận đơn online (`PENDING` → `CONFIRMED`) hoặc tạo đơn cho khách vãng lai (`CONFIRMED`) | Lễ tân | Cao |
| `CN09` | Check-in (Gán phòng) | Lễ tân chọn 1 phòng `AVAILABLE` đúng loại phòng khách đặt; đơn chuyển `CHECKED_IN`, phòng chuyển `OCCUPIED` | Lễ tân | Cao |
| `CN10` | Ghi nhận dịch vụ phát sinh | Lễ tân thêm dịch vụ (giặt ủi, ăn uống, đưa đón...) vào đơn đang `CHECKED_IN`; tự động tính `total_price` | Lễ tân | Trung bình |
| `CN11` | Lập hóa đơn & Thanh toán | Tự tính `tiền phòng (số đêm × đơn giá) + tiền dịch vụ`; xác nhận thanh toán (`CASH` / `TRANSFER`) → trạng thái `PAID` | Lễ tân | Cao |
| `CN12` | Check-out (Trả phòng) | Chỉ cho Check-out khi hóa đơn đã `PAID`; đơn chuyển `CHECKED_OUT`, phòng tự động chuyển sang `CLEANING` | Lễ tân | Cao |
| `CN13` | Quản lý dọn phòng & Bảo trì | Nhân viên dọn phòng xem danh sách phòng `CLEANING`/`MAINTENANCE`, xác nhận đã dọn xong (`AVAILABLE`) hoặc báo bảo trì kèm lý do (`MAINTENANCE`) | Dọn phòng | Trung bình |
| `CN14` | Quản lý danh mục & Báo cáo | Admin thêm/sửa/xóa Loại phòng, Phòng, Dịch vụ và xem báo cáo doanh thu theo khoảng thời gian, biểu đồ theo tháng | Admin | Trung bình |

---

## 4. Yêu cầu Phi chức năng
- **Bảo mật (`NFR01`):** Mật khẩu băm bằng `bcryptjs`; xác thực API qua JWT (`Bearer token`); phân quyền chặt chẽ ở cả Middleware Backend (`verifyToken`, `requireRole`) lẫn Frontend (`requireRole`). Không cho phép đăng ký vai trò `ADMIN` từ giao diện công khai.
- **Toàn vẹn dữ liệu (`NFR02`):** Chống đặt trùng phòng đồng thời (race condition) bằng transaction và khóa dòng `SELECT ... FOR UPDATE` trên bảng `room_types` / `bookings`.
- **Tính nhất quán nghiệp vụ (`NFR03`):** Không cho xóa loại phòng/phòng đang có khách hoặc đơn tham chiếu; dịch vụ đã phát sinh trong hóa đơn chỉ chuyển `is_active = false` khi xóa để giữ nguyên lịch sử hóa đơn cũ.
- **Khả dụng & Giao diện (`NFR04`):** Giao diện Web responsive trên Bootstrap 5.3, thông báo lỗi tiếng Việt rõ ràng, thời gian phản hồi API dưới 500ms trong môi trường mạng nội bộ.
