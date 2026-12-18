/* ==========================================================================
   js/mock-data.js - Dữ liệu giả lập & Mock API cho toàn bộ hệ thống Hotel QLKS
   Nhúng TRƯỚC js/api.js trong các trang HTML.
   Dữ liệu được lưu vào localStorage (key: 'qlks_mock_db') để giữ trạng thái khi F5.
   ========================================================================== */

const MOCK_DB_KEY = 'qlks_mock_db';

/**
 * Tạo chuỗi ngày YYYY-MM-DD lệch offsetDays so với hôm nay (theo giờ máy)
 * @param {number} offsetDays
 * @returns {string}
 */
function mockRelativeYmd(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Tạo dữ liệu khởi tạo ban đầu khớp cấu trúc 7 bảng PostgreSQL
 * @returns {object}
 */
function createInitialMockDb() {
  const today = mockRelativeYmd(0);
  const yesterday = mockRelativeYmd(-1);
  const twoDaysAgo = mockRelativeYmd(-2);
  const twoDaysLater = mockRelativeYmd(2);
  const threeDaysLater = mockRelativeYmd(3);
  const fourDaysLater = mockRelativeYmd(4);
  const sixDaysLater = mockRelativeYmd(6);

  return {
    // 1. Bảng users (5 tài khoản test gốc + 3 nhân viên PENDING + 1 REJECTED + khách mẫu)
    users: [
      {
        id: 1,
        full_name: 'Nguyễn Văn Khách',
        email: 'customer@test.com',
        phone: '0901000001',
        password: '123456',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        created_at: '2026-06-05T08:30:00.000Z',
      },
      {
        id: 2,
        full_name: 'Trần Thị Lễ Tân',
        email: 'letan@test.com',
        phone: '0901000002',
        password: '123456',
        role: 'RECEPTIONIST',
        status: 'ACTIVE',
        created_at: '2026-06-01T08:00:00.000Z',
      },
      {
        id: 3,
        full_name: 'Lê Văn Dọn Phòng',
        email: 'donphong@test.com',
        phone: '0901000003',
        password: '123456',
        role: 'HOUSEKEEPING',
        status: 'ACTIVE',
        created_at: '2026-06-01T08:15:00.000Z',
      },
      {
        id: 4,
        full_name: 'Phạm Quản Trị',
        email: 'admin@test.com',
        phone: '0901000004',
        password: '123456',
        role: 'ADMIN',
        status: 'ACTIVE',
        created_at: '2026-05-20T08:00:00.000Z',
      },
      {
        id: 5,
        full_name: 'Hoàng Nhân Viên Mới',
        email: 'nhanvienmoi@test.com',
        phone: '0901000005',
        password: '123456',
        role: 'RECEPTIONIST',
        status: 'PENDING',
        created_at: '2026-11-26T09:00:00.000Z',
      },
      {
        id: 6,
        full_name: 'Vũ Thị Mai',
        email: 'maiv@test.com',
        phone: '0901000006',
        password: '123456',
        role: 'HOUSEKEEPING',
        status: 'PENDING',
        created_at: '2026-11-27T10:20:00.000Z',
      },
      {
        id: 7,
        full_name: 'Đặng Minh Tuấn',
        email: 'tuandm@test.com',
        phone: '0901000007',
        password: '123456',
        role: 'RECEPTIONIST',
        status: 'PENDING',
        created_at: '2026-11-28T14:45:00.000Z',
      },
      {
        id: 8,
        full_name: 'Ngô Lan Anh',
        email: 'lananh@test.com',
        phone: '0901000008',
        password: '123456',
        role: 'HOUSEKEEPING',
        status: 'PENDING',
        created_at: '2026-11-29T07:10:00.000Z',
      },
      {
        id: 9,
        full_name: 'Bùi Quốc Hùng',
        email: 'hungbq@test.com',
        phone: '0901000009',
        password: '123456',
        role: 'RECEPTIONIST',
        status: 'REJECTED',
        created_at: '2026-11-20T11:00:00.000Z',
      },
      {
        id: 10,
        full_name: 'Nguyễn Thị Hương',
        email: 'huong.khach@test.com',
        phone: '0912345678',
        password: '123456',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        created_at: '2026-07-10T09:00:00.000Z',
      },
      {
        id: 11,
        full_name: 'Lê Minh Khang',
        email: 'khang.khach@test.com',
        phone: '0987654321',
        password: '123456',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        created_at: '2026-08-14T15:30:00.000Z',
      },
      {
        id: 12,
        full_name: 'Phạm Thu Thảo',
        email: 'thao.khach@test.com',
        phone: '0933445566',
        password: '123456',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        created_at: '2026-09-18T11:20:00.000Z',
      },
    ],

    // 2. Bảng room_types (3 loại phòng)
    room_types: [
      {
        id: 1,
        name: 'Standard',
        base_price: 500000,
        capacity: 2,
        description: 'Phòng tiêu chuẩn gọn gàng, đầy đủ tiện nghi cơ bản cho 2 khách.',
        image_url: '',
      },
      {
        id: 2,
        name: 'Deluxe',
        base_price: 800000,
        capacity: 3,
        description: 'Phòng rộng rãi có ban công thoáng mát, phù hợp nhóm 3 khách.',
        image_url: '',
      },
      {
        id: 3,
        name: 'Suite',
        base_price: 1500000,
        capacity: 4,
        description: 'Phòng hạng sang tách biệt phòng khách và phòng ngủ cho tối đa 4 khách.',
        image_url: '',
      },
    ],

    // 3. Bảng rooms (3 tầng x 5 phòng = 15 phòng; phòng OCCUPIED khớp đơn CHECKED_IN)
    rooms: [
      // Tầng 1
      { id: 1, room_number: '101', floor: 1, room_type_id: 1, status: 'AVAILABLE' },
      { id: 2, room_number: '102', floor: 1, room_type_id: 1, status: 'OCCUPIED' },
      { id: 3, room_number: '103', floor: 1, room_type_id: 2, status: 'AVAILABLE' },
      { id: 4, room_number: '104', floor: 1, room_type_id: 2, status: 'CLEANING' },
      { id: 5, room_number: '105', floor: 1, room_type_id: 3, status: 'AVAILABLE' },
      // Tầng 2
      { id: 6, room_number: '201', floor: 2, room_type_id: 1, status: 'AVAILABLE' },
      { id: 7, room_number: '202', floor: 2, room_type_id: 1, status: 'CLEANING' },
      { id: 8, room_number: '203', floor: 2, room_type_id: 2, status: 'OCCUPIED' },
      { id: 9, room_number: '204', floor: 2, room_type_id: 2, status: 'AVAILABLE' },
      { id: 10, room_number: '205', floor: 2, room_type_id: 3, status: 'AVAILABLE' },
      // Tầng 3
      { id: 11, room_number: '301', floor: 3, room_type_id: 1, status: 'MAINTENANCE' },
      { id: 12, room_number: '302', floor: 3, room_type_id: 2, status: 'AVAILABLE' },
      { id: 13, room_number: '303', floor: 3, room_type_id: 2, status: 'AVAILABLE' },
      { id: 14, room_number: '304', floor: 3, room_type_id: 3, status: 'OCCUPIED' },
      { id: 15, room_number: '305', floor: 3, room_type_id: 3, status: 'AVAILABLE' },
    ],

    // 4. Bảng bookings (đủ 5 trạng thái; 2 đơn đến hôm nay CONFIRMED và 1 đơn đi hôm nay CHECKED_IN)
    bookings: [
      {
        id: 101,
        customer_id: 1,
        customer_name: 'Nguyễn Văn Khách',
        customer_phone: '0901000001',
        room_type_id: 1,
        room_id: 2, // Phòng 102 (OCCUPIED) - Trả phòng hôm nay
        check_in_date: twoDaysAgo,
        check_out_date: today,
        guest_count: 2,
        status: 'CHECKED_IN',
        created_at: `${twoDaysAgo}T10:00:00.000Z`,
      },
      {
        id: 102,
        customer_id: 10,
        customer_name: 'Nguyễn Thị Hương',
        customer_phone: '0912345678',
        room_type_id: 2,
        room_id: 8, // Phòng 203 (OCCUPIED)
        check_in_date: yesterday,
        check_out_date: twoDaysLater,
        guest_count: 3,
        status: 'CHECKED_IN',
        created_at: `${yesterday}T14:20:00.000Z`,
      },
      {
        id: 103,
        customer_id: 11,
        customer_name: 'Lê Minh Khang',
        customer_phone: '0987654321',
        room_type_id: 3,
        room_id: 14, // Phòng 304 (OCCUPIED)
        check_in_date: yesterday,
        check_out_date: threeDaysLater,
        guest_count: 4,
        status: 'CHECKED_IN',
        created_at: `${yesterday}T09:15:00.000Z`,
      },
      {
        id: 104,
        customer_id: 12,
        customer_name: 'Phạm Thu Thảo',
        customer_phone: '0933445566',
        room_type_id: 2,
        room_id: null, // Đến hôm nay #1
        check_in_date: today,
        check_out_date: threeDaysLater,
        guest_count: 2,
        status: 'CONFIRMED',
        created_at: `${yesterday}T08:00:00.000Z`,
      },
      {
        id: 105,
        customer_id: 1,
        customer_name: 'Nguyễn Văn Khách',
        customer_phone: '0901000001',
        room_type_id: 3,
        room_id: null, // Đến hôm nay #2
        check_in_date: today,
        check_out_date: twoDaysLater,
        guest_count: 3,
        status: 'CONFIRMED',
        created_at: `${yesterday}T16:40:00.000Z`,
      },
      {
        id: 106,
        customer_id: 10,
        customer_name: 'Nguyễn Thị Hương',
        customer_phone: '0912345678',
        room_type_id: 1,
        room_id: null,
        check_in_date: fourDaysLater,
        check_out_date: sixDaysLater,
        guest_count: 1,
        status: 'PENDING',
        created_at: `${today}T06:30:00.000Z`,
      },
      {
        id: 107,
        customer_id: 12,
        customer_name: 'Phạm Thu Thảo',
        customer_phone: '0933445566',
        room_type_id: 1,
        room_id: null,
        check_in_date: '2026-11-15',
        check_out_date: '2026-11-17',
        guest_count: 2,
        status: 'CANCELLED',
        created_at: '2026-11-10T11:00:00.000Z',
      },
      // Các đơn CHECKED_OUT trong 6 tháng gần đây để tạo dữ liệu báo cáo doanh thu
      {
        id: 108,
        customer_id: 1,
        customer_name: 'Nguyễn Văn Khách',
        customer_phone: '0901000001',
        room_type_id: 2,
        room_id: 3,
        check_in_date: '2026-06-12',
        check_out_date: '2026-06-15',
        guest_count: 2,
        status: 'CHECKED_OUT',
        created_at: '2026-06-10T09:00:00.000Z',
      },
      {
        id: 109,
        customer_id: 10,
        customer_name: 'Nguyễn Thị Hương',
        customer_phone: '0912345678',
        room_type_id: 3,
        room_id: 5,
        check_in_date: '2026-07-18',
        check_out_date: '2026-07-21',
        guest_count: 4,
        status: 'CHECKED_OUT',
        created_at: '2026-07-15T10:00:00.000Z',
      },
      {
        id: 110,
        customer_id: 11,
        customer_name: 'Lê Minh Khang',
        customer_phone: '0987654321',
        room_type_id: 1,
        room_id: 1,
        check_in_date: '2026-08-20',
        check_out_date: '2026-08-23',
        guest_count: 2,
        status: 'CHECKED_OUT',
        created_at: '2026-08-18T13:00:00.000Z',
      },
      {
        id: 111,
        customer_id: 12,
        customer_name: 'Phạm Thu Thảo',
        customer_phone: '0933445566',
        room_type_id: 2,
        room_id: 9,
        check_in_date: '2026-09-08',
        check_out_date: '2026-09-12',
        guest_count: 3,
        status: 'CHECKED_OUT',
        created_at: '2026-09-05T15:00:00.000Z',
      },
      {
        id: 112,
        customer_id: 1,
        customer_name: 'Nguyễn Văn Khách',
        customer_phone: '0901000001',
        room_type_id: 3,
        room_id: 10,
        check_in_date: '2026-10-14',
        check_out_date: '2026-10-17',
        guest_count: 3,
        status: 'CHECKED_OUT',
        created_at: '2026-10-12T08:45:00.000Z',
      },
      {
        id: 113,
        customer_id: 11,
        customer_name: 'Lê Minh Khang',
        customer_phone: '0987654321',
        room_type_id: 2,
        room_id: 12,
        check_in_date: '2026-11-05',
        check_out_date: '2026-11-08',
        guest_count: 2,
        status: 'CHECKED_OUT',
        created_at: '2026-11-03T11:30:00.000Z',
      },
    ],

    // 5. Bảng services
    services: [
      { id: 1, name: 'Giặt là', price: 50000, unit: 'kg', is_active: true },
      { id: 2, name: 'Minibar', price: 120000, unit: 'lần', is_active: true },
      { id: 3, name: 'Ăn sáng', price: 150000, unit: 'suất', is_active: true },
      { id: 4, name: 'Đưa đón sân bay', price: 350000, unit: 'chuyến', is_active: true },
      { id: 5, name: 'Spa & Thư giãn', price: 400000, unit: 'lượt', is_active: true },
    ],

    // 6. Bảng booking_services
    booking_services: [
      { id: 1, booking_id: 101, service_id: 3, quantity: 2, total_price: 300000, created_at: '2026-11-28T07:30:00.000Z' },
      { id: 2, booking_id: 102, service_id: 2, quantity: 1, total_price: 120000, created_at: '2026-11-28T20:00:00.000Z' },
      { id: 3, booking_id: 103, service_id: 4, quantity: 1, total_price: 350000, created_at: '2026-11-28T13:00:00.000Z' },
      { id: 4, booking_id: 108, service_id: 3, quantity: 2, total_price: 300000, created_at: '2026-06-13T07:30:00.000Z' },
      { id: 5, booking_id: 109, service_id: 4, quantity: 1, total_price: 350000, created_at: '2026-07-18T12:00:00.000Z' },
      { id: 6, booking_id: 111, service_id: 1, quantity: 3, total_price: 150000, created_at: '2026-09-10T16:00:00.000Z' },
      { id: 7, booking_id: 112, service_id: 5, quantity: 2, total_price: 800000, created_at: '2026-10-15T18:00:00.000Z' },
      { id: 8, booking_id: 113, service_id: 2, quantity: 2, total_price: 240000, created_at: '2026-11-06T21:00:00.000Z' },
    ],

    // 7. Bảng invoices (hóa đơn PAID rải rác trong 6 tháng gần đây)
    invoices: [
      {
        id: 1,
        booking_id: 108,
        room_charge: 2400000,
        service_charge: 300000,
        total_amount: 2700000,
        payment_method: 'CASH',
        payment_status: 'PAID',
        paid_at: '2026-06-15T11:30:00.000Z',
      },
      {
        id: 2,
        booking_id: 109,
        room_charge: 4500000,
        service_charge: 350000,
        total_amount: 4850000,
        payment_method: 'TRANSFER',
        payment_status: 'PAID',
        paid_at: '2026-07-21T10:45:00.000Z',
      },
      {
        id: 3,
        booking_id: 110,
        room_charge: 1500000,
        service_charge: 0,
        total_amount: 1500000,
        payment_method: 'CASH',
        payment_status: 'PAID',
        paid_at: '2026-08-23T11:15:00.000Z',
      },
      {
        id: 4,
        booking_id: 111,
        room_charge: 3200000,
        service_charge: 150000,
        total_amount: 3350000,
        payment_method: 'TRANSFER',
        payment_status: 'PAID',
        paid_at: '2026-09-12T12:00:00.000Z',
      },
      {
        id: 5,
        booking_id: 112,
        room_charge: 4500000,
        service_charge: 800000,
        total_amount: 5300000,
        payment_method: 'TRANSFER',
        payment_status: 'PAID',
        paid_at: '2026-10-17T11:50:00.000Z',
      },
      {
        id: 6,
        booking_id: 113,
        room_charge: 2400000,
        service_charge: 240000,
        total_amount: 2640000,
        payment_method: 'CASH',
        payment_status: 'PAID',
        paid_at: '2026-11-08T11:20:00.000Z',
      },
    ],
  };
}

/**
 * Đọc mock DB từ localStorage; tự khởi tạo & đồng bộ user mới đăng ký từ register.html (nếu có)
 */
function getMockDb() {
  let db = null;
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    if (raw) {
      db = JSON.parse(raw);
    }
  } catch (_) {
    db = null;
  }

  if (!db || !Array.isArray(db.rooms) || !Array.isArray(db.users)) {
    db = createInitialMockDb();
    saveMockDb(db);
  }

  // Đồng bộ user đăng ký từ register.html (trường hợp register.html không nhúng mock-data.js)
  try {
    const extraRaw = localStorage.getItem('qlks_mock_registered_users');
    if (extraRaw) {
      const extraUsers = JSON.parse(extraRaw);
      let changed = false;
      extraUsers.forEach((u) => {
        const exists = db.users.some(
          (existing) => existing.email.toLowerCase() === String(u.email || '').toLowerCase()
        );
        if (!exists) {
          db.users.push({
            ...u,
            created_at: u.created_at || new Date().toISOString(),
          });
          changed = true;
        }
      });
      if (changed) saveMockDb(db);
    }
  } catch (_) {
    // Bỏ qua nếu dữ liệu phụ bị lỗi
  }

  return db;
}

function saveMockDb(db) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

/**
 * Khôi phục toàn bộ dữ liệu giả về trạng thái ban đầu
 * @returns {object}
 */
function resetMockDb() {
  localStorage.removeItem('qlks_mock_registered_users');
  const fresh = createInitialMockDb();
  saveMockDb(fresh);
  return fresh;
}

/* ==========================================================================
   HÀM HỖ TRỢ TÍNH TOÁN NGHIỆP VỤ MOCK
   ========================================================================== */

function mockCalcNights(checkInDate, checkOutDate) {
  const start = new Date(`${checkInDate}T00:00:00`);
  const end = new Date(`${checkOutDate}T00:00:00`);
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

function mockNextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function mockEnrichBooking(db, booking) {
  const customer = db.users.find((u) => u.id === booking.customer_id) || null;
  const roomType = db.room_types.find((rt) => rt.id === booking.room_type_id) || null;
  const room = booking.room_id ? db.rooms.find((r) => r.id === booking.room_id) || null : null;
  const invoice = db.invoices.find((inv) => inv.booking_id === booking.id) || null;

  return {
    ...booking,
    customer_name: booking.customer_name || (customer ? customer.full_name : 'Khách lẻ'),
    customer_phone: booking.customer_phone || (customer ? customer.phone : ''),
    customer: customer
      ? { id: customer.id, full_name: customer.full_name, phone: customer.phone, email: customer.email }
      : { full_name: booking.customer_name || 'Khách lẻ', phone: booking.customer_phone || '' },
    room_type: roomType,
    room,
    invoice_status: invoice ? invoice.payment_status : 'UNPAID',
    invoice_id: invoice ? invoice.id : null,
  };
}

function mockBuildInvoiceDetail(db, booking) {
  const roomType = db.room_types.find((rt) => rt.id === booking.room_type_id);
  const room = booking.room_id ? db.rooms.find((r) => r.id === booking.room_id) : null;
  const customer = db.users.find((u) => u.id === booking.customer_id);
  const nights = mockCalcNights(booking.check_in_date, booking.check_out_date);
  const roomCharge = nights * (roomType ? roomType.base_price : 0);

  const rawItems = db.booking_services.filter((bs) => bs.booking_id === booking.id);
  const serviceItems = rawItems.map((bs) => {
    const svc = db.services.find((s) => s.id === bs.service_id);
    return {
      ...bs,
      service_name: svc ? svc.name : `Dịch vụ #${bs.service_id}`,
      unit: svc ? svc.unit : '',
      unit_price: svc ? svc.price : Math.round(bs.total_price / Math.max(1, bs.quantity)),
    };
  });

  const serviceCharge = serviceItems.reduce((sum, item) => sum + Number(item.total_price || 0), 0);
  const totalAmount = roomCharge + serviceCharge;

  let invoice = db.invoices.find((inv) => inv.booking_id === booking.id);
  if (!invoice) {
    invoice = {
      id: mockNextId(db.invoices),
      booking_id: booking.id,
      room_charge: roomCharge,
      service_charge: serviceCharge,
      total_amount: totalAmount,
      payment_method: null,
      payment_status: 'UNPAID',
      paid_at: null,
    };
    db.invoices.push(invoice);
    saveMockDb(db);
  } else if (invoice.payment_status !== 'PAID') {
    invoice.room_charge = roomCharge;
    invoice.service_charge = serviceCharge;
    invoice.total_amount = totalAmount;
    saveMockDb(db);
  }

  return {
    ...invoice,
    nights,
    booking: {
      ...booking,
      customer_name: booking.customer_name || (customer ? customer.full_name : 'Khách lẻ'),
      customer_phone: booking.customer_phone || (customer ? customer.phone : ''),
    },
    room,
    room_type: roomType,
    items: serviceItems,
    services: serviceItems,
  };
}

function mockFormatMonthLabel(ym) {
  const [year, month] = ym.split('-');
  return `${month}/${year}`;
}

function mockListMonthsBetween(fromStr, toStr) {
  const [fy, fm] = fromStr.slice(0, 7).split('-').map(Number);
  const [ty, tm] = toStr.slice(0, 7).split('-').map(Number);
  const months = [];
  let y = fy;
  let m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    months.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (months.length > 36) break;
  }
  return months;
}

/* ==========================================================================
   MOCK ROUTER - Mô phỏng toàn bộ REST API của Backend
   Danh sách endpoint đang giả định:
   - GET    /rooms
   - GET    /room-types
   - GET    /bookings?status=X
   - POST   /bookings
   - POST   /bookings/:id/check-in
   - POST   /bookings/:id/check-out
   - GET    /services
   - POST   /bookings/:id/services
   - GET    /bookings/:id/invoice
   - POST   /invoices/:id/pay
   - GET    /admin/users?status=PENDING
   - PATCH  /admin/users/:id/status
   - GET    /reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD
   ========================================================================== */

async function mockRequest(path, method = 'GET', body = null) {
  // Giả lập độ trễ mạng nhẹ
  await new Promise((resolve) => setTimeout(resolve, 180));

  const upperMethod = String(method || 'GET').toUpperCase();
  const [pathname, queryString = ''] = String(path || '').split('?');
  const params = new URLSearchParams(queryString);
  const db = getMockDb();

  // 1. GET /rooms -> danh sách phòng kèm room_type (và khách đang ở nếu OCCUPIED)
  if (upperMethod === 'GET' && pathname === '/rooms') {
    return db.rooms
      .slice()
      .sort((a, b) => Number(a.room_number) - Number(b.room_number))
      .map((room) => {
        const roomType = db.room_types.find((rt) => rt.id === room.room_type_id) || null;
        const activeBooking =
          room.status === 'OCCUPIED'
            ? db.bookings.find((b) => b.room_id === room.id && b.status === 'CHECKED_IN') || null
            : null;
        return {
          ...room,
          room_type: roomType,
          current_booking: activeBooking
            ? {
                id: activeBooking.id,
                customer_name: activeBooking.customer_name,
                customer_phone: activeBooking.customer_phone,
                check_in_date: activeBooking.check_in_date,
                check_out_date: activeBooking.check_out_date,
              }
            : null,
        };
      });
  }

  // 2. GET /room-types
  if (upperMethod === 'GET' && pathname === '/room-types') {
    return db.room_types.slice();
  }

  // 2b. GET /availability?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD&guests=2
  if (upperMethod === 'GET' && pathname === '/availability') {
    const checkIn = params.get('check_in');
    const checkOut = params.get('check_out');
    const guests = Number(params.get('guests') || 1);
    const nights = mockCalcNights(checkIn, checkOut);
    const roomTypes = db.room_types
      .filter((rt) => rt.capacity >= guests)
      .map((rt) => {
        const usableRooms = db.rooms.filter(
          (r) => Number(r.room_type_id) === Number(rt.id) && r.status !== 'MAINTENANCE'
        ).length;
        const overlapping = db.bookings.filter((b) => {
          if (Number(b.room_type_id) !== Number(rt.id)) return false;
          if (!['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(b.status)) return false;
          return b.check_in_date < checkOut && b.check_out_date > checkIn;
        }).length;
        return {
          ...rt,
          available_count: Math.max(0, usableRooms - overlapping),
          total_price: Number(rt.base_price) * nights,
        };
      });
    return { check_in: checkIn, check_out: checkOut, nights, guests, room_types: roomTypes };
  }

  // 3. GET /bookings?status=X&customer_id=Y
  if (upperMethod === 'GET' && pathname === '/bookings') {
    const statusFilter = params.get('status');
    const customerIdFilter = params.get('customer_id');
    let list = db.bookings.slice();
    if (statusFilter && statusFilter !== 'ALL') {
      list = list.filter((b) => b.status === statusFilter);
    }
    if (customerIdFilter) {
      list = list.filter((b) => Number(b.customer_id) === Number(customerIdFilter));
    }
    list.sort((a, b) => b.id - a.id);
    return list.map((b) => mockEnrichBooking(db, b));
  }

  // 4. POST /bookings -> tạo đơn tại quầy (status CONFIRMED)
  if (upperMethod === 'POST' && pathname === '/bookings') {
    const {
      customer_name,
      phone,
      room_type_id,
      check_in_date,
      check_out_date,
      guest_count,
    } = body || {};

    const cleanName = String(customer_name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const roomTypeId = Number(room_type_id);
    const guests = Number(guest_count);

    if (!cleanName || !cleanPhone || !roomTypeId || !check_in_date || !check_out_date || !guests) {
      throw new Error('Vui lòng nhập đầy đủ thông tin đặt phòng');
    }
    if (!/^0\d{9}$/.test(cleanPhone)) {
      throw new Error('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0');
    }
    if (check_out_date <= check_in_date) {
      throw new Error('Ngày trả phòng phải sau ngày nhận phòng');
    }

    const roomType = db.room_types.find((rt) => rt.id === roomTypeId);
    if (!roomType) {
      throw new Error('Loại phòng không tồn tại');
    }
    if (guests < 1 || guests > roomType.capacity) {
      throw new Error(`Số khách vượt quá sức chứa tối đa (${roomType.capacity} người) của phòng ${roomType.name}`);
    }

    let customer = db.users.find((u) => u.phone === cleanPhone && u.role === 'CUSTOMER');
    if (!customer) {
      customer = {
        id: mockNextId(db.users),
        full_name: cleanName,
        email: `walkin_${Date.now()}@guest.local`,
        phone: cleanPhone,
        password: '',
        role: 'CUSTOMER',
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
      };
      db.users.push(customer);
    }

    const isOnlineCustomer = Boolean(body && body.customer_id);
    const newBooking = {
      id: mockNextId(db.bookings),
      customer_id: isOnlineCustomer ? Number(body.customer_id) : customer.id,
      customer_name: cleanName,
      customer_phone: cleanPhone,
      room_type_id: roomTypeId,
      room_id: null,
      check_in_date,
      check_out_date,
      guest_count: guests,
      note: body && body.note ? String(body.note).trim() : '',
      status: isOnlineCustomer ? 'PENDING' : 'CONFIRMED',
      created_at: new Date().toISOString(),
    };

    db.bookings.push(newBooking);
    saveMockDb(db);
    return mockEnrichBooking(db, newBooking);
  }

  // 4b. POST /bookings/:id/confirm
  let match = pathname.match(/^\/bookings\/(\d+)\/confirm$/);
  if (upperMethod === 'POST' && match) {
    const bookingId = Number(match[1]);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Không tìm thấy đơn đặt phòng');
    if (booking.status !== 'PENDING') throw new Error('Chỉ xác nhận được đơn đang Chờ xác nhận (PENDING)');
    booking.status = 'CONFIRMED';
    saveMockDb(db);
    return mockEnrichBooking(db, booking);
  }

  // 4c. POST /bookings/:id/cancel
  match = pathname.match(/^\/bookings\/(\d+)\/cancel$/);
  if (upperMethod === 'POST' && match) {
    const bookingId = Number(match[1]);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Không tìm thấy đơn đặt phòng');
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new Error('Chỉ có thể hủy đơn chưa nhận phòng');
    }
    booking.status = 'CANCELLED';
    saveMockDb(db);
    return mockEnrichBooking(db, booking);
  }

  // 5. POST /bookings/:id/check-in
  match = pathname.match(/^\/bookings\/(\d+)\/check-in$/);
  if (upperMethod === 'POST' && match) {
    const bookingId = Number(match[1]);
    const roomId = Number(body && body.room_id);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new Error('Không tìm thấy đơn đặt phòng');
    }
    if (booking.status !== 'CONFIRMED') {
      throw new Error('Chỉ có thể check-in đơn ở trạng thái Đã xác nhận (CONFIRMED)');
    }

    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) {
      throw new Error('Vui lòng chọn phòng hợp lệ');
    }
    if (room.status !== 'AVAILABLE') {
      throw new Error(`Phòng ${room.room_number} hiện không trống`);
    }
    if (room.room_type_id !== booking.room_type_id) {
      throw new Error('Phòng được chọn không đúng loại phòng khách đã đặt');
    }

    booking.room_id = room.id;
    booking.status = 'CHECKED_IN';
    room.status = 'OCCUPIED';
    saveMockDb(db);
    return mockEnrichBooking(db, booking);
  }

  // 6. POST /bookings/:id/check-out
  match = pathname.match(/^\/bookings\/(\d+)\/check-out$/);
  if (upperMethod === 'POST' && match) {
    const bookingId = Number(match[1]);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new Error('Không tìm thấy đơn đặt phòng');
    }
    if (booking.status !== 'CHECKED_IN') {
      throw new Error('Chỉ có thể check-out đơn đang ở trạng thái Đã nhận phòng (CHECKED_IN)');
    }

    const invoice = db.invoices.find((inv) => inv.booking_id === booking.id);
    if (!invoice || invoice.payment_status !== 'PAID') {
      throw new Error('Chưa thanh toán hóa đơn! Vui lòng mở hóa đơn và xác nhận thanh toán trước khi check-out.');
    }

    booking.status = 'CHECKED_OUT';
    if (booking.room_id) {
      const room = db.rooms.find((r) => r.id === booking.room_id);
      if (room) {
        room.status = 'CLEANING';
      }
    }
    saveMockDb(db);
    return mockEnrichBooking(db, booking);
  }

  // 7. GET /services
  if (upperMethod === 'GET' && pathname === '/services') {
    const includeInactive = params.get('include_inactive') === 'true';
    return includeInactive ? db.services.slice() : db.services.filter((s) => s.is_active);
  }

  // 7b. CRUD /rooms, /room-types, /services & /housekeeping/rooms
  if (upperMethod === 'POST' && pathname === '/rooms') {
    const roomNumber = String(body && body.room_number || '').trim();
    const floor = Number(body && body.floor);
    const roomTypeId = Number(body && body.room_type_id);
    if (!roomNumber || !floor || !roomTypeId) throw new Error('Thiếu thông tin phòng');
    if (db.rooms.some((r) => r.room_number === roomNumber)) throw new Error('Số phòng đã tồn tại');
    const created = { id: mockNextId(db.rooms), room_number: roomNumber, floor, room_type_id: roomTypeId, status: 'AVAILABLE', note: null };
    db.rooms.push(created);
    saveMockDb(db);
    return created;
  }
  match = pathname.match(/^\/rooms\/(\d+)$/);
  if (upperMethod === 'PUT' && match) {
    const room = db.rooms.find((r) => r.id === Number(match[1]));
    if (!room) throw new Error('Không tìm thấy phòng');
    if (room.status === 'OCCUPIED' && body.room_type_id && Number(body.room_type_id) !== room.room_type_id) {
      throw new Error(`Phòng ${room.room_number} đang có khách, không thể đổi loại phòng`);
    }
    if (body.room_number) room.room_number = String(body.room_number).trim();
    if (body.floor) room.floor = Number(body.floor);
    if (body.room_type_id) room.room_type_id = Number(body.room_type_id);
    saveMockDb(db);
    return room;
  }
  if (upperMethod === 'DELETE' && match) {
    const id = Number(match[1]);
    const idx = db.rooms.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Không tìm thấy phòng');
    if (db.rooms[idx].status === 'OCCUPIED') throw new Error('Không thể xóa phòng đang có khách');
    if (db.bookings.some((b) => Number(b.room_id) === id)) {
      throw new Error('Phòng đã có lịch sử đặt phòng, không thể xóa (hãy chuyển sang MAINTENANCE)');
    }
    db.rooms.splice(idx, 1);
    saveMockDb(db);
    return { id, deleted: true };
  }
  match = pathname.match(/^\/rooms\/(\d+)\/status$/);
  if (upperMethod === 'PATCH' && match) {
    const room = db.rooms.find((r) => r.id === Number(match[1]));
    if (!room) throw new Error('Không tìm thấy phòng');
    if (room.status === 'OCCUPIED') throw new Error('Phòng đang có khách, không thể đổi trạng thái trực tiếp');
    const nextStatus = String(body.status || room.status).toUpperCase();
    room.status = nextStatus;
    if (nextStatus === 'MAINTENANCE') {
      if (body.note !== undefined) room.note = body.note ? String(body.note).trim() : null;
    } else {
      room.note = body.note ? String(body.note).trim() : null;
    }
    saveMockDb(db);
    return room;
  }

  if (upperMethod === 'POST' && pathname === '/room-types') {
    const created = {
      id: mockNextId(db.room_types),
      name: String(body.name || '').trim(),
      base_price: Number(body.base_price),
      capacity: Number(body.capacity),
      description: String(body.description || ''),
      image_url: '',
    };
    db.room_types.push(created);
    saveMockDb(db);
    return created;
  }
  match = pathname.match(/^\/room-types\/(\d+)$/);
  if (upperMethod === 'PUT' && match) {
    const rt = db.room_types.find((t) => t.id === Number(match[1]));
    if (!rt) throw new Error('Không tìm thấy loại phòng');
    if (body.name) rt.name = String(body.name).trim();
    if (body.base_price) rt.base_price = Number(body.base_price);
    if (body.capacity) rt.capacity = Number(body.capacity);
    if (body.description !== undefined) rt.description = String(body.description);
    saveMockDb(db);
    return rt;
  }
  if (upperMethod === 'DELETE' && match) {
    const id = Number(match[1]);
    if (db.rooms.some((r) => r.room_type_id === id)) throw new Error('Loại phòng đang được sử dụng, không thể xóa');
    db.room_types = db.room_types.filter((t) => t.id !== id);
    saveMockDb(db);
    return { id, deleted: true };
  }

  if (upperMethod === 'POST' && pathname === '/services') {
    const created = {
      id: mockNextId(db.services),
      name: String(body.name || '').trim(),
      price: Number(body.price),
      unit: String(body.unit || 'lần').trim(),
      is_active: true,
    };
    db.services.push(created);
    saveMockDb(db);
    return created;
  }
  match = pathname.match(/^\/services\/(\d+)$/);
  if (upperMethod === 'PUT' && match) {
    const svc = db.services.find((s) => s.id === Number(match[1]));
    if (!svc) throw new Error('Không tìm thấy dịch vụ');
    if (body.name) svc.name = String(body.name).trim();
    if (body.price !== undefined) svc.price = Number(body.price);
    if (body.unit) svc.unit = String(body.unit).trim();
    if (body.is_active !== undefined) svc.is_active = Boolean(body.is_active);
    saveMockDb(db);
    return svc;
  }
  if (upperMethod === 'DELETE' && match) {
    const id = Number(match[1]);
    const svc = db.services.find((s) => s.id === id);
    if (!svc) throw new Error('Không tìm thấy dịch vụ');
    svc.is_active = false;
    saveMockDb(db);
    return { ...svc, deleted: false, message: 'Đã chuyển dịch vụ sang ngừng cung cấp' };
  }

  if (upperMethod === 'GET' && pathname === '/housekeeping/rooms') {
    const statusParam = String(params.get('status') || 'CLEANING').toUpperCase();
    const allowed = statusParam === 'ALL' ? ['CLEANING', 'MAINTENANCE', 'AVAILABLE'] : [statusParam];
    return db.rooms
      .filter((r) => allowed.includes(r.status))
      .map((r) => ({ ...r, room_type: db.room_types.find((t) => t.id === r.room_type_id) || null }));
  }
  match = pathname.match(/^\/housekeeping\/rooms\/(\d+)\/status$/);
  if (upperMethod === 'PATCH' && match) {
    const room = db.rooms.find((r) => r.id === Number(match[1]));
    if (!room) throw new Error('Không tìm thấy phòng');
    const nextStatus = String(body.status || '').toUpperCase();
    if (!['AVAILABLE', 'MAINTENANCE'].includes(nextStatus)) throw new Error('Trạng thái không hợp lệ');
    if (nextStatus === 'MAINTENANCE' && !String(body.note || '').trim()) {
      throw new Error('Vui lòng ghi lý do bảo trì');
    }
    room.status = nextStatus;
    room.note = nextStatus === 'MAINTENANCE' ? String(body.note).trim() : null;
    saveMockDb(db);
    return { ...room, message: `Đã cập nhật phòng ${room.room_number}` };
  }

  // 8. POST /bookings/:id/services
  match = pathname.match(/^\/bookings\/(\d+)\/services$/);
  if (upperMethod === 'POST' && match) {
    const bookingId = Number(match[1]);
    const serviceId = Number(body && body.service_id);
    const quantity = Number(body && body.quantity);

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new Error('Không tìm thấy đơn đặt phòng');
    }
    if (booking.status !== 'CHECKED_IN') {
      throw new Error('Chỉ có thể thêm dịch vụ cho khách đang lưu trú');
    }

    const existingInvoice = db.invoices.find((inv) => inv.booking_id === booking.id);
    if (existingInvoice && existingInvoice.payment_status === 'PAID') {
      throw new Error('Hóa đơn của đơn này đã thanh toán, không thể thêm dịch vụ phát sinh');
    }

    const service = db.services.find((s) => s.id === serviceId && s.is_active);
    if (!service) {
      throw new Error('Dịch vụ không tồn tại');
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Số lượng dịch vụ phải là số nguyên lớn hơn hoặc bằng 1');
    }

    const newItem = {
      id: mockNextId(db.booking_services),
      booking_id: booking.id,
      service_id: service.id,
      quantity,
      total_price: service.price * quantity,
      created_at: new Date().toISOString(),
    };
    db.booking_services.push(newItem);
    saveMockDb(db);

    // Cập nhật lại hóa đơn chưa thanh toán nếu đã khởi tạo
    if (existingInvoice && existingInvoice.payment_status !== 'PAID') {
      mockBuildInvoiceDetail(db, booking);
    }

    return {
      ...newItem,
      service_name: service.name,
      unit: service.unit,
      unit_price: service.price,
    };
  }

  // 8b. DELETE /service-usages/:id
  match = pathname.match(/^\/service-usages\/(\d+)$/);
  if (upperMethod === 'DELETE' && match) {
    const usageId = Number(match[1]);
    const idx = db.booking_services.findIndex((bs) => bs.id === usageId);
    if (idx === -1) throw new Error('Không tìm thấy bản ghi dịch vụ phát sinh');
    const usage = db.booking_services[idx];
    const booking = db.bookings.find((b) => b.id === usage.booking_id);
    if (booking && booking.status === 'CHECKED_OUT') {
      throw new Error('Không thể xóa dịch vụ của đơn đã hoàn tất trả phòng (CHECKED_OUT)');
    }
    const existingInvoice = db.invoices.find((inv) => inv.booking_id === usage.booking_id);
    if (existingInvoice && existingInvoice.payment_status === 'PAID') {
      throw new Error('Hóa đơn của đơn này đã thanh toán, không thể xóa dịch vụ phát sinh');
    }
    db.booking_services.splice(idx, 1);
    saveMockDb(db);
    if (booking && existingInvoice && existingInvoice.payment_status !== 'PAID') {
      mockBuildInvoiceDetail(db, booking);
    }
    return { message: 'Xóa dịch vụ phát sinh thành công', data: usage };
  }

  // 9. GET /bookings/:id/invoice
  match = pathname.match(/^\/bookings\/(\d+)\/invoice$/);
  if (upperMethod === 'GET' && match) {
    const bookingId = Number(match[1]);
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new Error('Không tìm thấy đơn đặt phòng');
    }
    return mockBuildInvoiceDetail(db, booking);
  }

  // 10. POST /invoices/:id/pay
  match = pathname.match(/^\/invoices\/(\d+)\/pay$/);
  if (upperMethod === 'POST' && match) {
    const invoiceId = Number(match[1]);
    const paymentMethod = body && body.payment_method;
    if (!['CASH', 'TRANSFER'].includes(paymentMethod)) {
      throw new Error('Phương thức thanh toán không hợp lệ (CASH hoặc TRANSFER)');
    }

    const invoice = db.invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) {
      throw new Error('Không tìm thấy hóa đơn');
    }
    if (invoice.payment_status === 'PAID') {
      throw new Error('Hóa đơn này đã được thanh toán trước đó');
    }

    invoice.payment_method = paymentMethod;
    invoice.payment_status = 'PAID';
    invoice.paid_at = new Date().toISOString();
    saveMockDb(db);

    const booking = db.bookings.find((b) => b.id === invoice.booking_id);
    return booking ? mockBuildInvoiceDetail(db, booking) : invoice;
  }

  // 11. GET /admin/users?status=PENDING
  if (upperMethod === 'GET' && pathname === '/admin/users') {
    const statusFilter = params.get('status');
    // Chỉ trả về tài khoản nhân viên (RECEPTIONIST / HOUSEKEEPING)
    const staffUsers = db.users
      .filter((u) => u.role === 'RECEPTIONIST' || u.role === 'HOUSEKEEPING')
      .map(({ password, ...safeUser }) => safeUser);

    const counts = {
      ALL: staffUsers.length,
      PENDING: staffUsers.filter((u) => u.status === 'PENDING').length,
      ACTIVE: staffUsers.filter((u) => u.status === 'ACTIVE').length,
      REJECTED: staffUsers.filter((u) => u.status === 'REJECTED').length,
    };

    const filtered =
      statusFilter && statusFilter !== 'ALL'
        ? staffUsers.filter((u) => u.status === statusFilter)
        : staffUsers;

    filtered.sort((a, b) => b.id - a.id);

    return {
      users: filtered,
      counts,
    };
  }

  // 12. PATCH /admin/users/:id/status
  match = pathname.match(/^\/admin\/users\/(\d+)\/status$/);
  if (upperMethod === 'PATCH' && match) {
    const userId = Number(match[1]);
    const nextStatus = body && body.status;
    if (!['ACTIVE', 'REJECTED'].includes(nextStatus)) {
      throw new Error('Trạng thái cập nhật không hợp lệ');
    }

    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      throw new Error('Không tìm thấy tài khoản nhân viên');
    }
    if (target.role === 'ADMIN' || target.role === 'CUSTOMER') {
      throw new Error('Chỉ được duyệt hoặc từ chối tài khoản nhân viên');
    }

    target.status = nextStatus;
    saveMockDb(db);

    const { password, ...safeUser } = target;
    return safeUser;
  }

  // 13. GET /reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD
  if (upperMethod === 'GET' && pathname === '/reports/revenue') {
    const from = params.get('from') || '2026-06-01';
    const to = params.get('to') || '2026-11-30';
    if (from > to) {
      throw new Error('Ngày bắt đầu không được lớn hơn ngày kết thúc');
    }

    const paidInvoices = db.invoices.filter((inv) => {
      if (inv.payment_status !== 'PAID' || !inv.paid_at) return false;
      const paidDate = inv.paid_at.slice(0, 10);
      return paidDate >= from && paidDate <= to;
    });

    const monthKeys = mockListMonthsBetween(from, to);
    const monthMap = {};
    monthKeys.forEach((m) => {
      monthMap[m] = { month: m, label: mockFormatMonthLabel(m), invoice_count: 0, revenue: 0 };
    });

    paidInvoices.forEach((inv) => {
      const m = inv.paid_at.slice(0, 7);
      if (!monthMap[m]) {
        monthMap[m] = { month: m, label: mockFormatMonthLabel(m), invoice_count: 0, revenue: 0 };
      }
      monthMap[m].invoice_count += 1;
      monthMap[m].revenue += Number(inv.total_amount || 0);
    });

    const byMonth = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
    const totalRevenue = paidInvoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
    const paidCount = paidInvoices.length;
    const avgRevenue = paidCount > 0 ? Math.round(totalRevenue / paidCount) : 0;

    return {
      from,
      to,
      summary: {
        total_revenue: totalRevenue,
        paid_invoice_count: paidCount,
        average_revenue: avgRevenue,
      },
      by_month: byMonth,
    };
  }

  throw new Error(`Mock API chưa hỗ trợ endpoint: ${upperMethod} ${pathname}`);
}
