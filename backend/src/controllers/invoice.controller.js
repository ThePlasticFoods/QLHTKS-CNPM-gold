const db = require('../config/db');
const AppError = require('../utils/AppError');

const ALLOWED_PAYMENT_METHODS = ['CASH', 'TRANSFER'];

function calcNights(checkIn, checkOut) {
  const start = new Date(`${String(checkIn).slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${String(checkOut).slice(0, 10)}T00:00:00Z`);
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
}

async function computeInvoiceAmounts(bookingId) {
  const bRes = await db.query(
    `SELECT
       b.id,
       b.customer_id,
       b.status,
       b.check_in_date,
       b.check_out_date,
       rt.base_price
     FROM bookings b
     JOIN room_types rt ON rt.id = b.room_type_id
     WHERE b.id = $1`,
    [bookingId]
  );
  const booking = bRes.rows[0];
  if (!booking) {
    throw new AppError(404, 'Không tìm thấy đơn đặt phòng');
  }

  const sRes = await db.query(
    `SELECT COALESCE(SUM(total_price), 0) AS service_charge
     FROM booking_services
     WHERE booking_id = $1`,
    [bookingId]
  );

  const nights = calcNights(booking.check_in_date, booking.check_out_date);
  const roomCharge = nights * Number(booking.base_price || 0);
  const serviceCharge = Number(sRes.rows[0]?.service_charge || 0);
  const totalAmount = roomCharge + serviceCharge;

  return {
    booking,
    nights,
    roomCharge,
    serviceCharge,
    totalAmount,
  };
}

/**
 * GET /api/invoices?booking_id=...&payment_status=...
 * Danh sách hóa đơn (CUSTOMER chỉ thấy hóa đơn của đơn thuộc về mình)
 */
async function listInvoices(req, res) {
  const { booking_id, payment_status } = req.query;
  const params = [];
  const conditions = [];

  if (booking_id !== undefined && booking_id !== '') {
    const parsedBookingId = Number(booking_id);
    if (!Number.isInteger(parsedBookingId) || parsedBookingId <= 0) {
      throw new AppError(400, 'booking_id không hợp lệ');
    }
    params.push(parsedBookingId);
    conditions.push(`i.booking_id = $${params.length}`);
  }

  if (payment_status !== undefined && payment_status !== '') {
    if (!['UNPAID', 'PAID'].includes(payment_status)) {
      throw new AppError(400, 'payment_status phải là UNPAID hoặc PAID');
    }
    params.push(payment_status);
    conditions.push(`i.payment_status = $${params.length}`);
  }

  if (req.user.role === 'CUSTOMER') {
    params.push(req.user.id);
    conditions.push(`b.customer_id = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT
       i.id,
       i.booking_id,
       i.room_charge,
       i.service_charge,
       i.total_amount,
       i.payment_method,
       i.payment_status,
       i.paid_at,
       b.status AS booking_status,
       b.check_in_date,
       b.check_out_date,
       b.customer_id,
       u.full_name AS customer_name,
       r.room_number
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     JOIN users u ON u.id = b.customer_id
     LEFT JOIN rooms r ON r.id = b.room_id
     ${whereSql}
     ORDER BY i.id DESC`,
    params
  );

  res.json({ data: rows });
}

/**
 * GET /api/invoices/:id
 * Chi tiết một hóa đơn
 */
async function getInvoiceById(req, res) {
  const invoiceId = Number(req.params.id);
  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    throw new AppError(400, 'ID hóa đơn không hợp lệ');
  }

  const { rows } = await db.query(
    `SELECT
       i.id,
       i.booking_id,
       i.room_charge,
       i.service_charge,
       i.total_amount,
       i.payment_method,
       i.payment_status,
       i.paid_at,
       b.status AS booking_status,
       b.check_in_date,
       b.check_out_date,
       b.customer_id,
       u.full_name AS customer_name,
       r.room_number
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     JOIN users u ON u.id = b.customer_id
     LEFT JOIN rooms r ON r.id = b.room_id
     WHERE i.id = $1`,
    [invoiceId]
  );

  const invoice = rows[0];
  if (!invoice) {
    throw new AppError(404, 'Không tìm thấy hóa đơn');
  }

  if (req.user.role === 'CUSTOMER' && invoice.customer_id !== req.user.id) {
    throw new AppError(403, 'Bạn không có quyền xem hóa đơn này');
  }

  res.json({ data: invoice });
}

/**
 * POST /api/invoices
 * Tạo hoặc tính lại hóa đơn theo booking_id (nếu chưa PAID thì cập nhật lại tiền phòng & dịch vụ)
 * Body: { booking_id }
 */
async function createOrRecalculateInvoice(req, res) {
  const { booking_id } = req.body || {};
  const bookingId = Number(booking_id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, 'booking_id không hợp lệ');
  }

  const { booking, nights, roomCharge, serviceCharge, totalAmount } =
    await computeInvoiceAmounts(bookingId);

  if (booking.status === 'CANCELLED') {
    throw new AppError(400, 'Không thể tạo hóa đơn cho đơn đã hủy (CANCELLED)');
  }

  const existingRes = await db.query(
    'SELECT id, payment_status FROM invoices WHERE booking_id = $1',
    [bookingId]
  );
  const existing = existingRes.rows[0];

  if (existing) {
    if (existing.payment_status === 'PAID') {
      throw new AppError(400, 'Hóa đơn đã thanh toán (PAID), không thể tính lại');
    }

    const updatedRes = await db.query(
      `UPDATE invoices
       SET room_charge = $1,
           service_charge = $2,
           total_amount = $3
       WHERE id = $4
       RETURNING *`,
      [roomCharge, serviceCharge, totalAmount, existing.id]
    );

    return res.json({
      message: 'Cập nhật lại giá trị hóa đơn thành công',
      nights,
      data: updatedRes.rows[0],
    });
  }

  const insertedRes = await db.query(
    `INSERT INTO invoices (booking_id, room_charge, service_charge, total_amount, payment_status)
     VALUES ($1, $2, $3, $4, 'UNPAID')
     RETURNING *`,
    [bookingId, roomCharge, serviceCharge, totalAmount]
  );

  res.status(201).json({
    message: 'Tạo hóa đơn thành công',
    nights,
    data: insertedRes.rows[0],
  });
}

/**
 * Lấy đầy đủ thông tin chi tiết hóa đơn (booking, room_type, room, customer, items/services)
 * đúng định dạng Frontend (staff-invoice.html, my-bookings.html) đang dùng.
 */
async function buildEnrichedInvoice(invoiceRow) {
  const bRes = await db.query(
    `SELECT
       b.id, b.customer_id, b.room_type_id, b.room_id, b.check_in_date, b.check_out_date,
       b.guest_count, b.status, b.created_at,
       u.full_name AS customer_name, u.phone AS customer_phone, u.email AS customer_email,
       rt.id AS rt_id, rt.name AS rt_name, rt.base_price AS rt_base_price, rt.capacity AS rt_capacity,
       r.id AS r_id, r.room_number AS r_room_number, r.floor AS r_floor, r.status AS r_status
     FROM bookings b
     JOIN users u ON u.id = b.customer_id
     JOIN room_types rt ON rt.id = b.room_type_id
     LEFT JOIN rooms r ON r.id = b.room_id
     WHERE b.id = $1`,
    [invoiceRow.booking_id]
  );
  const b = bRes.rows[0];
  const nights = b ? calcNights(b.check_in_date, b.check_out_date) : 1;

  const itemsRes = await db.query(
    `SELECT
       bs.id, bs.booking_id, bs.service_id, bs.quantity, bs.total_price, bs.created_at,
       s.name AS service_name, s.unit, s.price AS unit_price
     FROM booking_services bs
     JOIN services s ON s.id = bs.service_id
     WHERE bs.booking_id = $1
     ORDER BY bs.created_at ASC, bs.id ASC`,
    [invoiceRow.booking_id]
  );

  const items = itemsRes.rows.map((it) => ({
    ...it,
    unit_price: Number(it.unit_price || 0),
    total_price: Number(it.total_price || 0),
  }));

  return {
    ...invoiceRow,
    room_charge: Number(invoiceRow.room_charge || 0),
    service_charge: Number(invoiceRow.service_charge || 0),
    total_amount: Number(invoiceRow.total_amount || 0),
    nights,
    booking: b
      ? {
          id: b.id,
          customer_id: b.customer_id,
          room_type_id: b.room_type_id,
          room_id: b.room_id,
          check_in_date: b.check_in_date,
          check_out_date: b.check_out_date,
          guest_count: b.guest_count,
          status: b.status,
          customer_name: b.customer_name,
          customer_phone: b.customer_phone,
        }
      : null,
    customer: b
      ? { id: b.customer_id, full_name: b.customer_name, phone: b.customer_phone, email: b.customer_email }
      : null,
    room_type: b
      ? { id: b.rt_id, name: b.rt_name, base_price: Number(b.rt_base_price || 0), capacity: b.rt_capacity }
      : null,
    room: b && b.r_id ? { id: b.r_id, room_number: b.r_room_number, floor: b.r_floor, status: b.r_status } : null,
    items,
    services: items,
  };
}

/**
 * GET /api/bookings/:id/invoice
 * Tự tạo hoặc tính lại hóa đơn (nếu chưa PAID) rồi trả về đầy đủ chi tiết cho Frontend
 */
async function getBookingInvoice(req, res) {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, 'Mã đơn đặt phòng không hợp lệ');
  }

  const { booking, roomCharge, serviceCharge, totalAmount } = await computeInvoiceAmounts(bookingId);
  if (req.user.role === 'CUSTOMER' && booking.customer_id !== req.user.id) {
    throw new AppError(403, 'Bạn không có quyền xem hóa đơn này');
  }
  if (booking.status === 'CANCELLED') {
    throw new AppError(400, 'Không thể xuất hóa đơn cho đơn đã hủy (CANCELLED)');
  }

  const existingRes = await db.query('SELECT * FROM invoices WHERE booking_id = $1', [bookingId]);
  let invoiceRow = existingRes.rows[0];

  if (!invoiceRow) {
    const inserted = await db.query(
      `INSERT INTO invoices (booking_id, room_charge, service_charge, total_amount, payment_status)
       VALUES ($1, $2, $3, $4, 'UNPAID')
       RETURNING *`,
      [bookingId, roomCharge, serviceCharge, totalAmount]
    );
    invoiceRow = inserted.rows[0];
  } else if (invoiceRow.payment_status !== 'PAID') {
    const updated = await db.query(
      `UPDATE invoices SET room_charge = $1, service_charge = $2, total_amount = $3 WHERE id = $4 RETURNING *`,
      [roomCharge, serviceCharge, totalAmount, invoiceRow.id]
    );
    invoiceRow = updated.rows[0];
  }

  res.json(await buildEnrichedInvoice(invoiceRow));
}

/**
 * POST / PATCH /api/invoices/:id/pay
 * Xác nhận thanh toán hóa đơn
 * Body: { payment_method: 'CASH' | 'TRANSFER' }
 */
async function payInvoice(req, res) {
  const invoiceId = Number(req.params.id);
  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    throw new AppError(400, 'ID hóa đơn không hợp lệ');
  }

  const { payment_method } = req.body || {};
  if (!ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
    throw new AppError(400, 'payment_method phải là CASH hoặc TRANSFER');
  }

  const foundRes = await db.query(
    'SELECT id, payment_status FROM invoices WHERE id = $1',
    [invoiceId]
  );
  const invoice = foundRes.rows[0];
  if (!invoice) {
    throw new AppError(404, 'Không tìm thấy hóa đơn');
  }
  if (invoice.payment_status === 'PAID') {
    throw new AppError(400, 'Hóa đơn này đã được thanh toán trước đó');
  }

  const updatedRes = await db.query(
    `UPDATE invoices
     SET payment_method = $1,
         payment_status = 'PAID',
         paid_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [payment_method, invoiceId]
  );

  const enriched = await buildEnrichedInvoice(updatedRes.rows[0]);
  res.json({
    ...enriched,
    message: 'Thanh toán hóa đơn thành công',
    data: enriched,
  });
}

module.exports = {
  listInvoices,
  getInvoiceById,
  createOrRecalculateInvoice,
  getBookingInvoice,
  payInvoice,
};