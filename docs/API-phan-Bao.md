# API Phòng · Loại phòng · Dịch vụ · Dọn phòng — Nguyễn Chí Bảo

Base URL: `http://localhost:3000/api` · Định dạng khớp `frontend/js/api.js` (Trung):

- **Thành công** → trả thẳng JSON (mảng hoặc object), **không** bọc `{ success, data }`.
- **Lỗi** → mã HTTP 4xx/5xx + `{ "message": "..." }` (frontend hiện `message` lên toast).
- Cần đăng nhập → header `Authorization: Bearer <token>` (token từ `POST /api/auth/login` của Dân).

## Ghép vào khung backend của Dân

Trong `backend/server.js`:

```js
app.use('/api/room-types',   require('./src/routes/roomTypeRoutes'));
app.use('/api/rooms',        require('./src/routes/roomRoutes'));
app.use('/api/services',     require('./src/routes/serviceRoutes'));
app.use('/api/housekeeping', require('./src/routes/housekeepingRoutes'));
```

Code của Bảo cần 2 file trong khung của Dân:

| File | Cần có |
| --- | --- |
| `src/config/db.js` | `module.exports` một object có `.query(sql, params)` (Pool của `pg`). Nên đặt `types.setTypeParser(1082, v => v)` để cột DATE trả về chuỗi `YYYY-MM-DD` |
| `src/middleware/auth.js` | `verifyToken` (gắn `req.user = { id, role, full_name }`) và `authorizeRoles(...roles)`; lỗi trả `{ message }` với 401 / 403 |

## Loại phòng — `/api/room-types`

| Method | Đường dẫn | Quyền | Body / Query | Trả về |
| --- | --- | --- | --- | --- |
| GET | `/room-types` | công khai | | mảng loại phòng, rẻ → đắt |
| GET | `/room-types/:id` | công khai | | 1 loại phòng |
| POST | `/room-types` | ADMIN | `{ name, base_price, capacity, description?, image_url? }` | 201 + loại phòng mới |
| PUT | `/room-types/:id` | ADMIN | chỉ các trường muốn sửa | loại phòng sau khi sửa |
| DELETE | `/room-types/:id` | ADMIN | | `{ id, message }` · 409 nếu còn phòng / đơn |

```json
{ "id": 1, "name": "Standard", "base_price": 500000, "capacity": 2,
  "description": "Phòng tiêu chuẩn…", "image_url": "", "total_rooms": 5 }
```

## Phòng & sơ đồ trạng thái — `/api/rooms`

| Method | Đường dẫn | Quyền | Body / Query | Trả về |
| --- | --- | --- | --- | --- |
| GET | `/rooms` | RECEPTIONIST, ADMIN | `?floor=&status=&room_type_id=` (tùy chọn) | mảng phòng, theo tầng → số phòng |
| GET | `/rooms/floor-map` | RECEPTIONIST, ADMIN | | `{ summary, floors: [{ floor, available, rooms }] }` |
| GET | `/rooms/:id` | RECEPTIONIST, ADMIN | | 1 phòng |
| POST | `/rooms` | ADMIN | `{ room_number, floor, room_type_id, status?: AVAILABLE\|MAINTENANCE, note? }` | 201 + phòng mới |
| PUT | `/rooms/:id` | ADMIN | `{ room_number?, floor?, room_type_id?, note? }` | phòng sau khi sửa |
| PATCH | `/rooms/:id/status` | ADMIN | `{ status: AVAILABLE\|CLEANING\|MAINTENANCE, note? }` | phòng · 409 nếu phòng đang OCCUPIED |
| DELETE | `/rooms/:id` | ADMIN | | `{ id, message }` · 409 nếu đang có khách / đã có lịch sử |

Mỗi phòng (đúng dạng `staff-rooms.html` và `staff-bookings.html` đang đọc):

```json
{
  "id": 2, "room_number": "102", "floor": 1, "room_type_id": 1, "status": "OCCUPIED", "note": null,
  "room_type": { "id": 1, "name": "Standard", "base_price": 500000, "capacity": 2,
                 "description": "…", "image_url": "" },
  "current_booking": { "id": 101, "customer_id": 1, "customer_name": "Nguyễn Văn Khách",
                       "customer_phone": "0901000001", "check_in_date": "2026-11-29",
                       "check_out_date": "2026-12-01", "guest_count": 2 }
}
```

`current_booking` = `null` khi phòng không có đơn `CHECKED_IN`. **OCCUPIED chỉ đổi qua Check-in / Check-out của Dân**: lúc check-in set `rooms.status = 'OCCUPIED'`, lúc check-out set `'CLEANING'`.

## Dịch vụ — `/api/services`

| Method | Đường dẫn | Quyền | Body / Query | Trả về |
| --- | --- | --- | --- | --- |
| GET | `/services` | công khai | `?include_inactive=true` để lấy cả dịch vụ đã ngừng | mảng `{ id, name, price, unit, is_active }` |
| GET | `/services/:id` | công khai | | 1 dịch vụ |
| POST | `/services` | ADMIN | `{ name, price, unit? }` (unit mặc định `lần`) | 201 + dịch vụ mới |
| PUT | `/services/:id` | ADMIN | `{ name?, price?, unit?, is_active? }` | dịch vụ sau khi sửa |
| DELETE | `/services/:id` | ADMIN | | chưa ai dùng → `{ id, deleted: true }`; đã có trong đơn → chỉ ngừng cung cấp, `{ …, is_active: false, deleted: false }` |

Thêm dịch vụ vào đơn (`POST /api/bookings/:id/services`) là của Dương: `total_price = services.price × quantity` lúc thêm.

## Dọn phòng — `/api/housekeeping` (HOUSEKEEPING, ADMIN)

| Method | Đường dẫn | Body / Query | Trả về |
| --- | --- | --- | --- |
| GET | `/housekeeping/rooms` | `?status=CLEANING` (mặc định) \| `MAINTENANCE` \| `ALL` | mảng phòng, phòng trả sớm nhất lên đầu |
| PATCH | `/housekeeping/rooms/:id/status` | `{ status: "AVAILABLE" }` hoặc `{ status: "MAINTENANCE", note: "Vòi sen bị rò" }` | phòng sau khi đổi + `message` |

```json
{ "id": 4, "room_number": "104", "floor": 1, "room_type_id": 2, "status": "CLEANING", "note": null,
  "room_type": { "id": 2, "name": "Deluxe" }, "last_check_out_date": null }
```

| Chuyển | Được phép từ |
| --- | --- |
| → AVAILABLE (dọn xong / sửa xong) | CLEANING, MAINTENANCE |
| → MAINTENANCE (báo hỏng, bắt buộc `note`) | CLEANING, AVAILABLE |

Sai trạng thái (vd. bấm "dọn xong" 2 lần, hay phòng đang OCCUPIED) → **409**. Thiếu `note` khi báo bảo trì → **400**.

## Mã lỗi

| HTTP | Khi nào |
| --- | --- |
| 400 | Thiếu / sai dữ liệu (giá âm, status lạ, id không phải số…) |
| 401 | Chưa đăng nhập hoặc token hết hạn |
| 403 | Sai vai trò |
| 404 | Không tìm thấy |
| 409 | Trùng (tên, số phòng) · đang được dùng (xóa loại còn phòng) · sai trạng thái |
| 500 | Lỗi máy chủ (xem log terminal) |

Thử nhanh bằng Postman: import `docs/postman/QLKS-API-Bao.postman_collection.json`.
