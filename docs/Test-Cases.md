# Kế hoạch Kiểm thử & Bảng Test Case (`QLHTKS-CNPM`)

**Phụ trách:** Phạm Thu Hằng (QA Lead) & Cung Ánh Dương (BE/Unit Test)  
**Mục tiêu (Phần G - `Mi Bombo.docx`):** Đảm bảo tối thiểu 15 Test Case (hợp lệ, không hợp lệ, kiểm thử biên), Unit Test các hàm lõi và ghi nhận lỗi phát hiện cùng cách khắc phục.

---

## 1. Phạm vi & Chiến lược Kiểm thử (Test Plan)
- **Kiểm thử Đơn vị (Unit Test):** Chạy bằng `node --test` cho xử lý ngày tháng, trùng lịch (`isDateRangeOverlap`, `isValidYmd`, `calcNights`).
- **Kiểm thử Tích hợp API & Phân quyền:** Kiểm tra toàn bộ router Express (Auth, Availability, Bookings, Rooms, Room Types, Services, Housekeeping, Admin, Invoices, Reports).
- **Kiểm thử Giao diện & Luồng đầu-cuối (E2E Sandbox):** Kiểm tra toàn bộ 12 trang HTML với 4 vai trò (`CUSTOMER`, `RECEPTIONIST`, `HOUSEKEEPING`, `ADMIN`).

---

## 2. Bảng Test Case (22 Test Case: Hợp lệ / Không hợp lệ / Biên)

| Test ID | Chức năng | Loại case | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế | Pass/Fail |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC01` | Đăng ký Khách hàng | Hợp lệ | `full_name`, email mới, SĐT `0911111111`, MK `123456`, role `CUSTOMER` | HTTP `201`, `status = ACTIVE`, đăng nhập được ngay | Đúng như mong đợi | **Pass** |
| `TC02` | Đăng ký Nhân viên | Hợp lệ | Email mới, role `RECEPTIONIST` / `HOUSEKEEPING` | HTTP `201`, `status = PENDING`, chờ Admin duyệt | Đúng như mong đợi | **Pass** |
| `TC03` | Đăng ký vai trò ADMIN | Không hợp lệ (Bảo mật) | `role = 'ADMIN'` tại `/auth/register` | HTTP `400`, từ chối tự đăng ký quyền quản trị | Đúng như mong đợi | **Pass** |
| `TC04` | Đăng nhập sai mật khẩu | Không hợp lệ | `customer@test.com` + mật khẩu sai | HTTP `401`, báo `"Email hoặc mật khẩu không đúng"` | Đúng như mong đợi | **Pass** |
| `TC05` | Đăng nhập TK chưa duyệt | Không hợp lệ | `nhanvienmoi@test.com` (`PENDING`) | HTTP `403`, báo tài khoản đang chờ Admin duyệt | Đúng như mong đợi | **Pass** |
| `TC06` | Admin duyệt nhân viên | Hợp lệ | Admin gọi `PATCH /admin/users/:id/status` `{ status: 'ACTIVE' }` | Trạng thái thành `ACTIVE`, nhân viên đăng nhập được | Đúng như mong đợi | **Pass** |
| `TC07` | Phân quyền truy cập trái phép | Không hợp lệ | `CUSTOMER` gọi `/api/admin/users` hoặc `/api/rooms` | HTTP `403` (Backend), Frontend tự đẩy về trang chủ role | Đúng như mong đợi | **Pass** |
| `TC08` | Tìm phòng trống theo ngày | Hợp lệ | `check_in = hôm nay`, `check_out = +2 ngày`, `guests = 2` | Trả danh sách loại phòng kèm `available_count`, `total_price` | Đúng như mong đợi | **Pass** |
| `TC09` | Kiểm thử biên ngày trả phòng | Biên | `check_out_date == check_in_date` (hoặc `< check_in_date`) | HTTP `400`, báo `"Ngày trả phòng phải sau ngày nhận phòng"` | Đúng như mong đợi | **Pass** |
| `TC10` | Kiểm thử biên số khách | Biên | `guest_count = 3` đặt phòng `Standard` (sức chứa tối đa `2`) | HTTP `400`, báo vượt quá sức chứa tối đa | Đúng như mong đợi | **Pass** |
| `TC11` | Kiểm thử biên ngày nối tiếp | Biên | Đơn A `[01/12, 03/12)`, Đơn B `[03/12, 05/12)` cùng phòng | Không tính trùng lịch (`isDateRangeOverlap = false`), đặt được | Đúng như mong đợi | **Pass** |
| `TC12` | Đặt quá số lượng phòng trống | Không hợp lệ | Đặt liên tiếp khi `available_count = 0` | HTTP `409`, báo hết phòng trong khoảng ngày đã chọn | Đúng như mong đợi | **Pass** |
| `TC13` | Khách hủy đơn đặt phòng | Hợp lệ | Khách gọi `POST /bookings/:id/cancel` khi đơn `PENDING`/`CONFIRMED` | Đơn chuyển `CANCELLED`, trả lại phòng trống | Đúng như mong đợi | **Pass** |
| `TC14` | Lễ tân xác nhận & Check-in | Hợp lệ | Lễ tân xác nhận đơn `PENDING` → chọn phòng `AVAILABLE` đúng loại | Đơn `CHECKED_IN`, phòng chuyển `OCCUPIED` | Đúng như mong đợi | **Pass** |
| `TC15` | Check-in nhầm loại phòng | Không hợp lệ | Đơn đặt `Standard`, chọn gán phòng `Deluxe` | HTTP `409`, từ chối gán sai loại phòng | Đúng như mong đợi | **Pass** |
| `TC16` | Thêm dịch vụ phát sinh | Hợp lệ | `POST /bookings/:id/services` với `quantity = 2` | HTTP `201`, `total_price = 2 × unit_price` | Đúng như mong đợi | **Pass** |
| `TC17` | Kiểm thử biên số lượng dịch vụ | Biên | `quantity = 0` hoặc `-1` | HTTP `400`, bắt buộc số nguyên dương `> 0` | Đúng như mong đợi | **Pass** |
| `TC18` | Check-out khi chưa thanh toán | Không hợp lệ | `POST /bookings/:id/check-out` khi hóa đơn `UNPAID` | HTTP `409`, chặn check-out và yêu cầu thanh toán trước | Đúng như mong đợi | **Pass** |
| `TC19` | Thanh toán & Check-out thành công | Hợp lệ | `POST /invoices/:id/pay` (`CASH`) → `POST /bookings/:id/check-out` | Hóa đơn `PAID`, đơn `CHECKED_OUT`, phòng sang `CLEANING` | Đúng như mong đợi | **Pass** |
| `TC20` | Buồng phòng hoàn tất dọn | Hợp lệ | `HOUSEKEEPING` gọi `PATCH /housekeeping/rooms/:id/status` `{ status: 'AVAILABLE' }` | Phòng chuyển `AVAILABLE` sẵn sàng đón khách | Đúng như mong đợi | **Pass** |
| `TC21` | Báo bảo trì thiếu lý do | Không hợp lệ | `{ status: 'MAINTENANCE', note: '' }` | HTTP `400`, yêu cầu bắt buộc ghi lý do bảo trì | Đúng như mong đợi | **Pass** |
| `TC22` | Báo cáo doanh thu theo khoảng ngày | Hợp lệ | `GET /reports/revenue?from=2026-06-01&to=2026-11-30` | Trả `summary.total_revenue = room + service` & `by_month` khớp hóa đơn `PAID` | Đúng như mong đợi | **Pass** |

---

## 3. Nhật ký Lỗi phát hiện & Cách khắc phục (Bug Log)

| Mã lỗi | Vị trí | Mô tả lỗi phát hiện | Cách khắc phục |
| :---: | :--- | :--- | :--- |
| `BUG-01` | `frontend/register.html` | Khi đã đăng nhập sẵn vẫn mở được trang đăng ký (Navbar hiện tên user nhưng giữa trang là form đăng ký) | Thêm `redirectIfAuthenticated()` ở đầu `register.html` giống `login.html` |
| `BUG-02` | `frontend/js/housekeeping.js` | Lỗi cú pháp ở `escapeText` (`'" '` và thiếu dấu `)` đóng `({ ... })`), đồng thời gọi `/rooms` bị chặn `403` với role `HOUSEKEEPING` | Sửa lại hàm `escapeText` và chuyển sang endpoint `/housekeeping/rooms` |
| `BUG-03` | `frontend/js/profile.js` | Có đoạn code thừa nằm ngoài `submit` listener gọi hàm `saveMockUserProfile` không tồn tại + phụ thuộc `ROLE_BADGES` bị xóa ở `navbar.js` mới | Xóa đoạn code thừa, sửa scope trong `initializeProfile`, thêm fallback class badge |
| `BUG-04` | `frontend/index.html` | Gọi `GET /api/rooms` & `/api/bookings` trực tiếp khiến khách chưa đăng nhập bị Backend trả `401` và đá sang `login.html` | Đổi sang gọi endpoint công khai `GET /api/availability?check_in=...&check_out=...` |
| `BUG-05` | `backend/src/routes/index.js` & `auth.js` | Nhánh của Dương thiếu mount route của Bảo và thiếu alias `authorizeRoles` trong `auth.js` | Hợp nhất toàn bộ route Bảo + Dân + Dương và giữ `authorizeRoles = requireRole` |
| `BUG-06` | `backend/src/controllers/` (Dương) | Lệch API contract với Frontend: `GET /admin/users?status=ALL` bị `400`; `GET /reports/revenue` thiếu `by_month`/`paid_invoice_count`; thiếu `POST /bookings/:id/services`, `GET /bookings/:id/invoice`, `POST /invoices/:id/pay` | Chuẩn hóa response & bổ sung các route tương thích Frontend trong khi vẫn giữ pass 100% unit/integration test |
| `BUG-07` | `frontend/staff-bookings.html` | Thiếu tab & nút **Xác nhận** đơn `PENDING` do khách đặt online tạo ra | Bổ sung tab `Chờ xác nhận` và nút `Xác nhận` / `Hủy` gọi `/bookings/:id/confirm` & `/cancel` |
