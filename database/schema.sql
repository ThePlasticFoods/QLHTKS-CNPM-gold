-- =============================================================================
--  HỆ THỐNG WEB QUẢN LÝ KHÁCH SẠN (QLHTKS-CNPM) — Nhóm 1
--  File       : database/schema.sql
--  Người viết : Nguyễn Chí Bảo (Developer DB & BE)
--  CSDL       : PostgreSQL 13+ (chạy trong Query Tool của pgAdmin 4 trên database hotel_db)
--
--  7 bảng, đặt tên cột theo đúng note phân công của nhóm và khớp với js/mock-data.js
--  của frontend (Trung):
--    1. users             Tài khoản 4 vai trò
--    2. room_types        Loại phòng (base_price, capacity)
--    3. rooms             Phòng thật theo tầng + trạng thái hiện tại
--    4. bookings          Đơn đặt phòng (room_id NULL khi mới đặt, gán khi check-in)
--    5. services          Danh mục dịch vụ
--    6. booking_services  Dịch vụ phát sinh của từng đơn
--    7. invoices          Hóa đơn & thanh toán (1 đơn – 1 hóa đơn)
--
--  Quy ước: tiền VND kiểu INTEGER; trạng thái là VARCHAR + CHECK.
--  Chạy lại được nhiều lần: xóa bảng cũ rồi tạo lại (MẤT HẾT DỮ LIỆU CŨ).
-- =============================================================================

DROP TABLE IF EXISTS invoices          CASCADE;
DROP TABLE IF EXISTS booking_services  CASCADE;
DROP TABLE IF EXISTS bookings          CASCADE;
DROP TABLE IF EXISTS services          CASCADE;
DROP TABLE IF EXISTS rooms             CASCADE;
DROP TABLE IF EXISTS room_types        CASCADE;
DROP TABLE IF EXISTS users             CASCADE;


-- -----------------------------------------------------------------------------
-- 1. users — Tài khoản
--    Khách hàng đăng ký mặc định ACTIVE; nhân viên đăng ký mặc định PENDING để Admin duyệt.
--    Khách vãng lai đặt tại quầy cũng được tạo 1 dòng CUSTOMER (password_hash = '' → không đăng nhập được).
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id             SERIAL        PRIMARY KEY,
    full_name      VARCHAR(100)  NOT NULL,
    email          VARCHAR(100)  NOT NULL UNIQUE,
    phone          VARCHAR(15),
    password_hash  VARCHAR(255)  NOT NULL,                 -- chuỗi băm bcrypt
    role           VARCHAR(20)   NOT NULL DEFAULT 'CUSTOMER',
    status         VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE',
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_users_role   CHECK (role   IN ('CUSTOMER', 'RECEPTIONIST', 'HOUSEKEEPING', 'ADMIN')),
    CONSTRAINT chk_users_status CHECK (status IN ('ACTIVE', 'PENDING', 'REJECTED'))
);


-- -----------------------------------------------------------------------------
-- 2. room_types — Loại phòng
-- -----------------------------------------------------------------------------
CREATE TABLE room_types (
    id           SERIAL        PRIMARY KEY,
    name         VARCHAR(50)   NOT NULL UNIQUE,
    base_price   INTEGER       NOT NULL,                   -- giá niêm yết / đêm (VND)
    capacity     INTEGER       NOT NULL,                   -- số khách tối đa
    description  TEXT,
    image_url    VARCHAR(255),

    CONSTRAINT chk_room_types_price    CHECK (base_price > 0),
    CONSTRAINT chk_room_types_capacity CHECK (capacity > 0)
);


-- -----------------------------------------------------------------------------
-- 3. rooms — Phòng
--    status: AVAILABLE (trống) · OCCUPIED (có khách, set khi check-in)
--            CLEANING (chờ dọn, set khi check-out) · MAINTENANCE (bảo trì)
--    note  : cột thêm ngoài note phân công, lưu lý do bảo trì khi nhân viên dọn phòng báo hỏng.
-- -----------------------------------------------------------------------------
CREATE TABLE rooms (
    id            SERIAL       PRIMARY KEY,
    room_number   VARCHAR(10)  NOT NULL UNIQUE,
    floor         INTEGER      NOT NULL,
    room_type_id  INTEGER      NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    status        VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',
    note          TEXT,

    CONSTRAINT chk_rooms_floor  CHECK (floor >= 1),
    CONSTRAINT chk_rooms_status CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'))
);


-- -----------------------------------------------------------------------------
-- 4. bookings — Đơn đặt phòng
--    - Khách đặt theo LOẠI phòng; room_id = NULL khi mới đặt, lễ tân gán phòng khi check-in.
--    - Tên / SĐT khách lấy qua customer_id → users (không lưu lặp trong bookings).
--    - Khoảng lưu trú [check_in_date, check_out_date): đêm của ngày trả phòng không tính.
--    Trạng thái: PENDING → CONFIRMED → CHECKED_IN → CHECKED_OUT ; hoặc → CANCELLED
-- -----------------------------------------------------------------------------
CREATE TABLE bookings (
    id              SERIAL       PRIMARY KEY,
    customer_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    room_type_id    INTEGER      NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    room_id         INTEGER      REFERENCES rooms(id) ON DELETE RESTRICT,
    check_in_date   DATE         NOT NULL,
    check_out_date  DATE         NOT NULL,
    guest_count     INTEGER      NOT NULL DEFAULT 1,
    status          VARCHAR(20)  NOT NULL DEFAULT 'CONFIRMED',
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_bookings_dates  CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_bookings_guests CHECK (guest_count > 0),
    CONSTRAINT chk_bookings_status CHECK (status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED')),
    -- Đã check-in hoặc check-out thì bắt buộc đã được gán phòng
    CONSTRAINT chk_bookings_room_assigned CHECK (status NOT IN ('CHECKED_IN', 'CHECKED_OUT') OR room_id IS NOT NULL)
);

-- Một phòng chỉ có tối đa 1 đơn đang ở (CHECKED_IN) tại một thời điểm
CREATE UNIQUE INDEX uq_bookings_room_checked_in ON bookings(room_id) WHERE status = 'CHECKED_IN';
-- Tăng tốc kiểm tra trùng lịch theo loại phòng + ngày, và lịch sử đặt của khách
CREATE INDEX idx_bookings_type_dates ON bookings(room_type_id, check_in_date, check_out_date);
CREATE INDEX idx_bookings_customer   ON bookings(customer_id);


-- -----------------------------------------------------------------------------
-- 5. services — Danh mục dịch vụ
--    Dịch vụ đã từng được dùng thì không xóa hẳn, chỉ ngừng cung cấp (is_active = FALSE).
-- -----------------------------------------------------------------------------
CREATE TABLE services (
    id         SERIAL        PRIMARY KEY,
    name       VARCHAR(100)  NOT NULL UNIQUE,
    price      INTEGER       NOT NULL,
    unit       VARCHAR(20)   NOT NULL DEFAULT 'lần',       -- kg, lần, suất, chuyến, lượt...
    is_active  BOOLEAN       NOT NULL DEFAULT TRUE,

    CONSTRAINT chk_services_price CHECK (price >= 0)
);


-- -----------------------------------------------------------------------------
-- 6. booking_services — Dịch vụ phát sinh
--    total_price = giá dịch vụ TẠI THỜI ĐIỂM THÊM × số lượng (admin đổi giá sau không ảnh hưởng).
-- -----------------------------------------------------------------------------
CREATE TABLE booking_services (
    id           SERIAL     PRIMARY KEY,
    booking_id   INTEGER    NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    service_id   INTEGER    NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    quantity     INTEGER    NOT NULL DEFAULT 1,
    total_price  INTEGER    NOT NULL,
    created_at   TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_booking_services_qty   CHECK (quantity > 0),
    CONSTRAINT chk_booking_services_price CHECK (total_price >= 0)
);

CREATE INDEX idx_booking_services_booking ON booking_services(booking_id);


-- -----------------------------------------------------------------------------
-- 7. invoices — Hóa đơn (mỗi đơn đặt phòng có tối đa 1 hóa đơn)
--    total_amount = room_charge + service_charge (+ phụ phí nếu có), do API hóa đơn tính.
-- -----------------------------------------------------------------------------
CREATE TABLE invoices (
    id              SERIAL       PRIMARY KEY,
    booking_id      INTEGER      NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
    room_charge     INTEGER      NOT NULL DEFAULT 0,
    service_charge  INTEGER      NOT NULL DEFAULT 0,
    total_amount    INTEGER      NOT NULL DEFAULT 0,
    payment_method  VARCHAR(20),                           -- NULL khi chưa thanh toán
    payment_status  VARCHAR(20)  NOT NULL DEFAULT 'UNPAID',
    paid_at         TIMESTAMP,

    CONSTRAINT chk_invoices_amounts CHECK (room_charge >= 0 AND service_charge >= 0 AND total_amount >= 0),
    CONSTRAINT chk_invoices_method  CHECK (payment_method IS NULL OR payment_method IN ('CASH', 'TRANSFER')),
    CONSTRAINT chk_invoices_status  CHECK (payment_status IN ('UNPAID', 'PAID')),
    -- Đã thanh toán thì phải có hình thức và thời điểm thanh toán
    CONSTRAINT chk_invoices_paid    CHECK (payment_status = 'UNPAID' OR (paid_at IS NOT NULL AND payment_method IS NOT NULL))
);

CREATE INDEX idx_invoices_paid_at ON invoices(paid_at);   -- thống kê doanh thu theo tháng


COMMENT ON TABLE users            IS 'Tài khoản: khách hàng, lễ tân, dọn phòng, quản trị';
COMMENT ON TABLE room_types       IS 'Loại phòng: giá niêm yết/đêm, sức chứa';
COMMENT ON TABLE rooms            IS 'Phòng theo tầng và trạng thái hiện tại';
COMMENT ON TABLE bookings         IS 'Đơn đặt phòng theo loại phòng, gán phòng khi check-in';
COMMENT ON TABLE services         IS 'Danh mục dịch vụ khách sạn';
COMMENT ON TABLE booking_services IS 'Dịch vụ phát sinh của từng đơn đặt phòng';
COMMENT ON TABLE invoices         IS 'Hóa đơn và thanh toán của đơn đặt phòng';
