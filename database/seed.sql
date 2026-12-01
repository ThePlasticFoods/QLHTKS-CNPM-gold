-- =============================================================================
--  HỆ THỐNG WEB QUẢN LÝ KHÁCH SẠN (QLHTKS-CNPM) — Nhóm 1
--  File       : database/seed.sql
--  Người viết : Nguyễn Chí Bảo (Developer DB & BE)
--  Chạy SAU schema.sql (Query Tool của pgAdmin 4 trên database hotel_db).
--
--  Dữ liệu mẫu GIỐNG HỆT dữ liệu giả trong frontend/js/mock-data.js (Trung), nên khi
--  đổi USE_MOCK = false trong js/api.js thì giao diện vẫn hiện đúng những phòng / đơn đó.
--    - 12 tài khoản (5 tài khoản test, 3 nhân viên PENDING, 1 REJECTED, 3 khách)
--    - 3 loại phòng, 15 phòng (3 tầng × 5 phòng)
--    - 13 đơn đặt phòng (101–113) đủ 5 trạng thái
--    - 5 dịch vụ, 8 dịch vụ phát sinh, 6 hóa đơn đã thanh toán (tháng 6 → 11/2026)
--
--  Mật khẩu mọi tài khoản test: 123456  (chuỗi dưới là bcrypt cost 10 của "123456")
--  Đơn 101–106 dùng ngày tương đối so với HÔM NAY (CURRENT_DATE) giống mock, để luôn có
--  khách đến hôm nay / đang ở / trả phòng hôm nay mỗi lần chạy lại seed.
-- =============================================================================

TRUNCATE invoices, booking_services, bookings, services, rooms, room_types, users
    RESTART IDENTITY CASCADE;


-- 1. users ---------------------------------------------------------------------
INSERT INTO users (id, full_name, email, phone, password_hash, role, status, created_at) VALUES
 (1,  'Nguyễn Văn Khách',    'customer@test.com',    '0901000001', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'CUSTOMER',     'ACTIVE',   '2026-06-05 08:30:00'),
 (2,  'Trần Thị Lễ Tân',     'letan@test.com',       '0901000002', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'RECEPTIONIST', 'ACTIVE',   '2026-06-01 08:00:00'),
 (3,  'Lê Văn Dọn Phòng',    'donphong@test.com',    '0901000003', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'HOUSEKEEPING', 'ACTIVE',   '2026-06-01 08:15:00'),
 (4,  'Phạm Quản Trị',       'admin@test.com',       '0901000004', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'ADMIN',        'ACTIVE',   '2026-05-20 08:00:00'),
 (5,  'Hoàng Nhân Viên Mới', 'nhanvienmoi@test.com', '0901000005', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'RECEPTIONIST', 'PENDING',  '2026-11-26 09:00:00'),
 (6,  'Vũ Thị Mai',          'maiv@test.com',        '0901000006', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'HOUSEKEEPING', 'PENDING',  '2026-11-27 10:20:00'),
 (7,  'Đặng Minh Tuấn',      'tuandm@test.com',      '0901000007', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'RECEPTIONIST', 'PENDING',  '2026-11-28 14:45:00'),
 (8,  'Ngô Lan Anh',         'lananh@test.com',      '0901000008', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'HOUSEKEEPING', 'PENDING',  '2026-11-29 07:10:00'),
 (9,  'Bùi Quốc Hùng',       'hungbq@test.com',      '0901000009', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'RECEPTIONIST', 'REJECTED', '2026-11-20 11:00:00'),
 (10, 'Nguyễn Thị Hương',    'huong.khach@test.com', '0912345678', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'CUSTOMER',     'ACTIVE',   '2026-07-10 09:00:00'),
 (11, 'Lê Minh Khang',       'khang.khach@test.com', '0987654321', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'CUSTOMER',     'ACTIVE',   '2026-08-14 15:30:00'),
 (12, 'Phạm Thu Thảo',       'thao.khach@test.com',  '0933445566', '$2a$10$SUUcKdNugu9qYjGFuFOzCeu4MozX25hJ5PalvsT9FSN6Rk66cBTuu', 'CUSTOMER',     'ACTIVE',   '2026-09-18 11:20:00');


-- 2. room_types ----------------------------------------------------------------
INSERT INTO room_types (id, name, base_price, capacity, description, image_url) VALUES
 (1, 'Standard', 500000,  2, 'Phòng tiêu chuẩn gọn gàng, đầy đủ tiện nghi cơ bản cho 2 khách.',          ''),
 (2, 'Deluxe',   800000,  3, 'Phòng rộng rãi có ban công thoáng mát, phù hợp nhóm 3 khách.',             ''),
 (3, 'Suite',    1500000, 4, 'Phòng hạng sang tách biệt phòng khách và phòng ngủ cho tối đa 4 khách.', '');


-- 3. rooms (phòng OCCUPIED khớp với đơn CHECKED_IN bên dưới) --------------------
INSERT INTO rooms (id, room_number, floor, room_type_id, status, note) VALUES
 -- Tầng 1
 (1,  '101', 1, 1, 'AVAILABLE',   NULL),
 (2,  '102', 1, 1, 'OCCUPIED',    NULL),   -- đơn 101
 (3,  '103', 1, 2, 'AVAILABLE',   NULL),
 (4,  '104', 1, 2, 'CLEANING',    NULL),
 (5,  '105', 1, 3, 'AVAILABLE',   NULL),
 -- Tầng 2
 (6,  '201', 2, 1, 'AVAILABLE',   NULL),
 (7,  '202', 2, 1, 'CLEANING',    NULL),
 (8,  '203', 2, 2, 'OCCUPIED',    NULL),   -- đơn 102
 (9,  '204', 2, 2, 'AVAILABLE',   NULL),
 (10, '205', 2, 3, 'AVAILABLE',   NULL),
 -- Tầng 3
 (11, '301', 3, 1, 'MAINTENANCE', 'Điều hòa không lạnh, đã báo kỹ thuật'),
 (12, '302', 3, 2, 'AVAILABLE',   NULL),
 (13, '303', 3, 2, 'AVAILABLE',   NULL),
 (14, '304', 3, 3, 'OCCUPIED',    NULL),   -- đơn 103
 (15, '305', 3, 3, 'AVAILABLE',   NULL);


-- 4. bookings ------------------------------------------------------------------
INSERT INTO bookings (id, customer_id, room_type_id, room_id, check_in_date, check_out_date, guest_count, status, created_at) VALUES
 -- Đang ở (CHECKED_IN): 101 trả phòng hôm nay
 (101, 1,  1, 2,    CURRENT_DATE - 2, CURRENT_DATE,     2, 'CHECKED_IN',  (CURRENT_DATE - 2) + TIME '10:00'),
 (102, 10, 2, 8,    CURRENT_DATE - 1, CURRENT_DATE + 2, 3, 'CHECKED_IN',  (CURRENT_DATE - 1) + TIME '14:20'),
 (103, 11, 3, 14,   CURRENT_DATE - 1, CURRENT_DATE + 3, 4, 'CHECKED_IN',  (CURRENT_DATE - 1) + TIME '09:15'),
 -- Đến hôm nay, chờ check-in (CONFIRMED, chưa gán phòng)
 (104, 12, 2, NULL, CURRENT_DATE,     CURRENT_DATE + 3, 2, 'CONFIRMED',   (CURRENT_DATE - 1) + TIME '08:00'),
 (105, 1,  3, NULL, CURRENT_DATE,     CURRENT_DATE + 2, 3, 'CONFIRMED',   (CURRENT_DATE - 1) + TIME '16:40'),
 -- Chờ xác nhận / đã hủy
 (106, 10, 1, NULL, CURRENT_DATE + 4, CURRENT_DATE + 6, 1, 'PENDING',     CURRENT_DATE + TIME '06:30'),
 (107, 12, 1, NULL, '2026-11-15',     '2026-11-17',     2, 'CANCELLED',   '2026-11-10 11:00:00'),
 -- Đã trả phòng (CHECKED_OUT) — dữ liệu báo cáo doanh thu 6 tháng
 (108, 1,  2, 3,    '2026-06-12',     '2026-06-15',     2, 'CHECKED_OUT', '2026-06-10 09:00:00'),
 (109, 10, 3, 5,    '2026-07-18',     '2026-07-21',     4, 'CHECKED_OUT', '2026-07-15 10:00:00'),
 (110, 11, 1, 1,    '2026-08-20',     '2026-08-23',     2, 'CHECKED_OUT', '2026-08-18 13:00:00'),
 (111, 12, 2, 9,    '2026-09-08',     '2026-09-12',     3, 'CHECKED_OUT', '2026-09-05 15:00:00'),
 (112, 1,  3, 10,   '2026-10-14',     '2026-10-17',     3, 'CHECKED_OUT', '2026-10-12 08:45:00'),
 (113, 11, 2, 12,   '2026-11-05',     '2026-11-08',     2, 'CHECKED_OUT', '2026-11-03 11:30:00');


-- 5. services ------------------------------------------------------------------
INSERT INTO services (id, name, price, unit, is_active) VALUES
 (1, 'Giặt là',         50000,  'kg',     TRUE),
 (2, 'Minibar',         120000, 'lần',    TRUE),
 (3, 'Ăn sáng',         150000, 'suất',   TRUE),
 (4, 'Đưa đón sân bay', 350000, 'chuyến', TRUE),
 (5, 'Spa & Thư giãn',  400000, 'lượt',   TRUE);


-- 6. booking_services (total_price = giá × số lượng) ----------------------------
INSERT INTO booking_services (id, booking_id, service_id, quantity, total_price, created_at) VALUES
 (1, 101, 3, 2, 300000, (CURRENT_DATE - 1) + TIME '07:30'),
 (2, 102, 2, 1, 120000, (CURRENT_DATE - 1) + TIME '20:00'),
 (3, 103, 4, 1, 350000, (CURRENT_DATE - 1) + TIME '13:00'),
 (4, 108, 3, 2, 300000, '2026-06-13 07:30:00'),
 (5, 109, 4, 1, 350000, '2026-07-18 12:00:00'),
 (6, 111, 1, 3, 150000, '2026-09-10 16:00:00'),
 (7, 112, 5, 2, 800000, '2026-10-15 18:00:00'),
 (8, 113, 2, 2, 240000, '2026-11-06 21:00:00');


-- 7. invoices (room_charge = số đêm × base_price; total = room + service) --------
INSERT INTO invoices (id, booking_id, room_charge, service_charge, total_amount, payment_method, payment_status, paid_at) VALUES
 (1, 108, 2400000, 300000, 2700000, 'CASH',     'PAID', '2026-06-15 11:30:00'),
 (2, 109, 4500000, 350000, 4850000, 'TRANSFER', 'PAID', '2026-07-21 10:45:00'),
 (3, 110, 1500000, 0,      1500000, 'CASH',     'PAID', '2026-08-23 11:15:00'),
 (4, 111, 3200000, 150000, 3350000, 'TRANSFER', 'PAID', '2026-09-12 12:00:00'),
 (5, 112, 4500000, 800000, 5300000, 'TRANSFER', 'PAID', '2026-10-17 11:50:00'),
 (6, 113, 2400000, 240000, 2640000, 'CASH',     'PAID', '2026-11-08 11:20:00');


-- Đưa bộ đếm SERIAL về sau id lớn nhất (vì ở trên chèn id thủ công),
-- để lần INSERT tiếp theo từ API không bị trùng khóa chính.
SELECT setval(pg_get_serial_sequence('users', 'id'),            (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('room_types', 'id'),       (SELECT MAX(id) FROM room_types));
SELECT setval(pg_get_serial_sequence('rooms', 'id'),            (SELECT MAX(id) FROM rooms));
SELECT setval(pg_get_serial_sequence('bookings', 'id'),         (SELECT MAX(id) FROM bookings));
SELECT setval(pg_get_serial_sequence('services', 'id'),         (SELECT MAX(id) FROM services));
SELECT setval(pg_get_serial_sequence('booking_services', 'id'), (SELECT MAX(id) FROM booking_services));
SELECT setval(pg_get_serial_sequence('invoices', 'id'),         (SELECT MAX(id) FROM invoices));


-- Kiểm tra nhanh: mỗi bảng có bao nhiêu dòng
SELECT 'users' AS bang, COUNT(*) AS so_dong FROM users
UNION ALL SELECT 'room_types',       COUNT(*) FROM room_types
UNION ALL SELECT 'rooms',            COUNT(*) FROM rooms
UNION ALL SELECT 'bookings',         COUNT(*) FROM bookings
UNION ALL SELECT 'services',         COUNT(*) FROM services
UNION ALL SELECT 'booking_services', COUNT(*) FROM booking_services
UNION ALL SELECT 'invoices',         COUNT(*) FROM invoices;
