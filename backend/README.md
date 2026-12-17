# Backend API — QLHTKS (Node.js + Express + PostgreSQL)

Phạm vi chính: khung `backend/`, Auth & phân quyền, tìm phòng trống (chống trùng lịch), đặt / xác nhận / hủy đơn, Check-in / Check-out.

## 1. Chạy

```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env  -> rồi sửa DB_PASSWORD, JWT_SECRET
npm start                 # hoặc: npm run dev  (tự khởi động lại khi sửa code)
```

Trước đó chạy `database/schema.sql` rồi `database/seed.sql` trên database `hotel_db` (pgAdmin 4 → Query Tool).
Tài khoản mẫu (mật khẩu `123456`): `customer@test.com`, `letan@test.com`, `donphong@test.com`, `admin@test.com`.

## 2. Chạy test

1. Tạo thêm database **`hotel_test`** trong pgAdmin (test sẽ xóa & nạp lại dữ liệu của DB này, **không đụng `hotel_db`**).
2. `npm test` → 24 test (unit test hàm ngày + test API Auth/Booking, gồm cả test 10 request đặt phòng cùng lúc).

Thêm bộ test mới: tạo `tests/<tên>.spec.js` rồi `require` trong `tests/all.test.js`.

## 3. Cấu trúc

```text
backend/
├── server.js                  # đọc .env, kiểm tra kết nối DB, mở cổng
├── src/
│   ├── app.js                 # cấu hình Express (cors, json, routes, xử lý lỗi)
│   ├── config/db.js           # Pool pg + withTransaction()
│   ├── middleware/auth.js     # verifyToken, requireRole(...roles)
│   ├── middleware/errorHandler.js
│   ├── routes/index.js        # Nơi gắn các router API
│   ├── routes/auth.routes.js, booking.routes.js
│   ├── controllers/auth.controller.js, booking.controller.js
│   └── utils/AppError.js, dates.js, availability.js
└── tests/
```

**Quy ước chung cho Backend**

- Lỗi nghiệp vụ: `throw new AppError(409, 'Thông báo tiếng Việt')` → client nhận `{ "message": "..." }` (khớp `js/api.js`). Không cần `try/catch` trong controller (Express 5 tự bắt lỗi async).
- Bảo vệ route: `router.post('/x', verifyToken, requireRole('ADMIN'), controller.x)`. `req.user` = `{ id, full_name, email, phone, role, status }`.
- Luôn truyền tham số SQL bằng `$1, $2…`, **không nối chuỗi** (chống SQL Injection).
- Nhiều câu UPDATE phải cùng thành công → dùng `db.withTransaction(async (client) => { ... })`.
- Cột `DATE` trả về chuỗi `YYYY-MM-DD`, `NUMERIC` trả về `number` (đã cấu hình trong `db.js`).

## 4. API

Header cho API cần đăng nhập: `Authorization: Bearer <token>`. Lỗi luôn có dạng `{ "message": "..." }`.

| Method | Endpoint | Quyền | Body / Query | Kết quả |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | công khai | | `{ status: "ok" }` |
| POST | `/api/auth/register` | công khai | `{ full_name, email, phone, password, role }` (role: `CUSTOMER` \| `RECEPTIONIST` \| `HOUSEKEEPING`) | `201 { message, user }` — khách `ACTIVE`, nhân viên `PENDING` |
| POST | `/api/auth/login` | công khai | `{ email, password }` | `{ token, user }`; `401` sai thông tin, `403` đang chờ duyệt / bị từ chối |
| GET | `/api/auth/me` | đã đăng nhập | | `user` |
| GET | `/api/availability` | công khai | `?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD&guests=2` | `{ check_in, check_out, nights, guests, room_types: [{ id, name, base_price, capacity, description, image_url, total_rooms, available_count, total_price }] }` |
| GET | `/api/bookings` | CUSTOMER (chỉ đơn của mình), RECEPTIONIST, ADMIN | `?status=PENDING\|CONFIRMED\|CHECKED_IN\|CHECKED_OUT\|CANCELLED\|ALL` | `[booking]` (mới nhất trước) |
| GET | `/api/bookings/:id` | như trên | | `booking` |
| POST | `/api/bookings` | CUSTOMER | `{ room_type_id, check_in_date, check_out_date, guest_count }` | `201 booking` trạng thái `PENDING` |
| POST | `/api/bookings` | RECEPTIONIST, ADMIN (đặt tại quầy) | thêm `{ customer_name, phone }` | `201 booking` trạng thái `CONFIRMED` |
| POST | `/api/bookings/:id/confirm` | RECEPTIONIST, ADMIN | | `PENDING → CONFIRMED` |
| POST | `/api/bookings/:id/cancel` | CUSTOMER (đơn của mình, trước ngày nhận), RECEPTIONIST, ADMIN | | `PENDING/CONFIRMED → CANCELLED` |
| POST | `/api/bookings/:id/check-in` | RECEPTIONIST, ADMIN | `{ room_id }` | `CONFIRMED → CHECKED_IN`, phòng → `OCCUPIED` |
| POST | `/api/bookings/:id/check-out` | RECEPTIONIST, ADMIN | | cần hóa đơn `PAID`; `CHECKED_IN → CHECKED_OUT`, phòng → `CLEANING` |

**Đối tượng `booking`** (giống `mock-data.js`):

```json
{
  "id": 104, "customer_id": 12, "room_type_id": 2, "room_id": 3,
  "check_in_date": "2026-12-01", "check_out_date": "2026-12-04",
  "guest_count": 2, "status": "CHECKED_IN", "created_at": "2026-11-30T08:00:00.000Z",
  "nights": 3,
  "customer_name": "Phạm Thu Thảo", "customer_phone": "0933445566",
  "customer": { "id": 12, "full_name": "Phạm Thu Thảo", "phone": "0933445566", "email": "thao.khach@test.com" },
  "room_type": { "id": 2, "name": "Deluxe", "base_price": 800000, "capacity": 3, "description": "...", "image_url": "" },
  "room": { "id": 3, "room_number": "103", "floor": 1, "room_type_id": 2, "status": "OCCUPIED" },
  "invoice_status": "UNPAID", "invoice_id": null
}
```

**Mã lỗi:** `400` dữ liệu sai · `401` chưa đăng nhập / token hết hạn · `403` không đủ quyền · `404` không tìm thấy · `409` xung đột nghiệp vụ (hết phòng, sai trạng thái, phòng không trống…).

## 5. Quy tắc nghiệp vụ chính

- **Chống trùng lịch:** khoảng lưu trú là `[check_in, check_out)` — khách trả phòng sáng ngày X thì khách khác nhận phòng ngày X được. Số phòng trống của 1 loại = số phòng không bảo trì − số đơn (`PENDING`, `CONFIRMED`, `CHECKED_IN`) **ở đêm đông nhất** trong khoảng khách chọn.
- **Đặt cùng lúc:** khi tạo đơn, transaction khóa dòng `room_types` (`SELECT … FOR UPDATE`) trước khi đếm, nên 2 người không thể cùng lấy phòng cuối cùng (có test 10 request đồng thời).
- Đơn online chỉ gắn **loại phòng**; **số phòng cụ thể gán khi Check-in**, phòng phải đúng loại và đang `AVAILABLE`.
- Check-in chỉ trong khoảng `check_in_date ≤ hôm nay < check_out_date`. Tối đa 30 đêm / đơn.
- Khách lẻ tại quầy: tìm khách theo SĐT, chưa có thì tạo tài khoản `CUSTOMER` không đăng nhập được.
