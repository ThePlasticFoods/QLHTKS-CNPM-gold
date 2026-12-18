const db = require('../config/db');
const AppError = require('../utils/AppError');

/**
 * GET /api/service-usages?booking_id=...
 * Danh sách dịch vụ phát sinh (có thể lọc theo booking_id) kèm tổng tiền dịch vụ
 */
async function listServiceUsages(req, res) {
  const { booking_id } = req.query;
  const params = [];
  let whereSql = '';

  if (booking_id !== undefined && booking_id !== '') {
    const parsedBookingId = Number(booking_id);
    if (!Number.isInteger(parsedBookingId) || parsedBookingId <= 0) {
      throw new AppError(400, 'booking_id không hợp lệ');
    }
    params.push(parsedBookingId);
    whereSql = 'WHERE bs.booking_id = $1';
  }

  const sql = `
    SELECT
      bs.id,
      bs.booking_id,
      bs.service_id,
      s.name AS service_name,
      s.unit,
      s.price AS unit_price,
      bs.quantity,
      bs.total_price,
      bs.created_at,
      b.status AS booking_status,
      r.room_number
    FROM booking_services bs
    JOIN services s ON s.id = bs.service_id
    JOIN bookings b ON b.id = bs.booking_id
    LEFT JOIN rooms r ON r.id = b.room_id
    ${whereSql}
    ORDER BY bs.created_at DESC, bs.id DESC
  `;

  const { rows } = await db.query(sql, params);
  const totalServiceCharge = rows.reduce((sum, item) => sum + Number(item.total_price || 0), 0);

  res.json({
    data: rows,
    total_service_charge: totalServiceCharge,
  });
}

/**
 * POST /api/service-usages
 * Ghi nhận dịch vụ phát sinh cho đơn đặt phòng
 * Body: { booking_id, service_id, quantity }
 */
async function createServiceUsage(req, res) {
  const { booking_id, service_id, quantity } = req.body || {};

  const bookingId = Number(booking_id);
  const serviceId = Number(service_id);
  const qty = Number(quantity);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, 'booking_id không hợp lệ');
  }
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    throw new AppError(400, 'service_id không hợp lệ');
  }
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new AppError(400, 'quantity phải là số nguyên lớn hơn 0');
  }

  const bookingRes = await db.query(
    'SELECT id, status, room_id FROM bookings WHERE id = $1',
    [bookingId]
  );
  const booking = bookingRes.rows[0];
  if (!booking) {
    throw new AppError(404, 'Không tìm thấy đơn đặt phòng');
  }
  if (booking.status === 'CANCELLED' || booking.status === 'CHECKED_OUT') {
    throw new AppError(400, `Không thể thêm dịch vụ cho đơn ở trạng thái ${booking.status}`);
  }

  const invoiceRes = await db.query(
    'SELECT id, payment_status FROM invoices WHERE booking_id = $1',
    [bookingId]
  );
  const existingInvoice = invoiceRes.rows[0];
  if (existingInvoice && existingInvoice.payment_status === 'PAID') {
    throw new AppError(409, 'Hóa đơn của đơn này đã thanh toán, không thể thêm dịch vụ phát sinh');
  }

  const serviceRes = await db.query(
    'SELECT id, name, price, unit, is_active FROM services WHERE id = $1',
    [serviceId]
  );
  const service = serviceRes.rows[0];
  if (!service) {
    throw new AppError(404, 'Không tìm thấy dịch vụ');
  }
  if (!service.is_active) {
    throw new AppError(400, 'Dịch vụ hiện đang ngừng cung cấp');
  }

  const totalPrice = Number(service.price) * qty;

  const insertRes = await db.query(
    `INSERT INTO booking_services (booking_id, service_id, quantity, total_price)
     VALUES ($1, $2, $3, $4)
     RETURNING id, booking_id, service_id, quantity, total_price, created_at`,
    [bookingId, serviceId, qty, totalPrice]
  );

  res.status(201).json({
    message: 'Ghi nhận dịch vụ phát sinh thành công',
    data: {
      ...insertRes.rows[0],
      service_name: service.name,
      unit: service.unit,
      unit_price: Number(service.price),
    },
  });
}

/**
 * DELETE /api/service-usages/:id
 * Xóa một mục dịch vụ phát sinh (nếu đơn chưa CHECKED_OUT)
 */
async function deleteServiceUsage(req, res) {
  const usageId = Number(req.params.id);
  if (!Number.isInteger(usageId) || usageId <= 0) {
    throw new AppError(400, 'ID dịch vụ phát sinh không hợp lệ');
  }

  const foundRes = await db.query(
    `SELECT bs.id, bs.booking_id, b.status AS booking_status, i.payment_status
     FROM booking_services bs
     JOIN bookings b ON b.id = bs.booking_id
     LEFT JOIN invoices i ON i.booking_id = bs.booking_id
     WHERE bs.id = $1`,
    [usageId]
  );
  const usage = foundRes.rows[0];
  if (!usage) {
    throw new AppError(404, 'Không tìm thấy bản ghi dịch vụ phát sinh');
  }
  if (usage.booking_status === 'CHECKED_OUT') {
    throw new AppError(400, 'Không thể xóa dịch vụ của đơn đã hoàn tất trả phòng (CHECKED_OUT)');
  }
  if (usage.payment_status === 'PAID') {
    throw new AppError(409, 'Hóa đơn của đơn này đã thanh toán, không thể xóa dịch vụ phát sinh');
  }

  const deletedRes = await db.query(
    'DELETE FROM booking_services WHERE id = $1 RETURNING *',
    [usageId]
  );

  res.json({
    message: 'Xóa dịch vụ phát sinh thành công',
    data: deletedRes.rows[0],
  });
}

/**
 * POST /api/bookings/:id/services
 * Wrapper tương thích đường dẫn Frontend: lấy booking_id từ req.params.id
 */
async function createServiceUsageForBooking(req, res) {
  req.body = { ...(req.body || {}), booking_id: req.params.id };
  return createServiceUsage(req, res);
}

module.exports = {
  listServiceUsages,
  createServiceUsage,
  createServiceUsageForBooking,
  deleteServiceUsage,
};