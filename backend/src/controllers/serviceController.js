// =============================================================================
//  API Dịch vụ (CRUD) — Nguyễn Chí Bảo
//  Mount: app.use('/api/services', require('./routes/serviceRoutes'))
//
//  Mỗi dịch vụ: { id, name, price, unit, is_active }
//  (Ghi dịch vụ phát sinh cho từng đơn — POST /api/bookings/:id/services — là API của Dương,
//   dùng bảng booking_services.)
// =============================================================================

const db = require('../config/db');
const {
  sendOk, sendError, handleDbError, isReferencedError, toPositiveInt, toNonNegativeInt, isNonEmptyString,
} = require('../utils/helpers');

// GET /api/services                       — dịch vụ đang cung cấp (công khai; staff-bookings.html dùng)
// GET /api/services?include_inactive=true — gồm cả dịch vụ đã ngừng (trang quản trị)
exports.getAllServices = async (req, res) => {
  const includeInactive = String(req.query.include_inactive).toLowerCase() === 'true';
  try {
    const { rows } = await db.query(
      `SELECT id, name, price, unit, is_active
         FROM services
        ${includeInactive ? '' : 'WHERE is_active = TRUE'}
        ORDER BY id`
    );
    return sendOk(res, rows);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// GET /api/services/:id — Chi tiết dịch vụ (công khai)
exports.getServiceById = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã dịch vụ không hợp lệ');

  try {
    const { rows } = await db.query('SELECT id, name, price, unit, is_active FROM services WHERE id = $1', [id]);
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy dịch vụ');
    return sendOk(res, rows[0]);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// POST /api/services — Thêm dịch vụ (ADMIN)
// body: { name, price, unit? }   (unit mặc định 'lần')
exports.createService = async (req, res) => {
  const body = req.body || {};
  const price = toNonNegativeInt(body.price);

  if (!isNonEmptyString(body.name)) return sendError(res, 400, 'Tên dịch vụ không được để trống');
  if (price === null) return sendError(res, 400, 'Giá dịch vụ phải là số nguyên >= 0 (VND)');
  if (body.unit !== undefined && !isNonEmptyString(body.unit)) {
    return sendError(res, 400, 'Đơn vị tính không được để trống');
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO services (name, price, unit)
       VALUES ($1, $2, COALESCE($3, 'lần'))
       RETURNING id, name, price, unit, is_active`,
      [body.name.trim(), price, body.unit?.trim() ?? null]
    );
    return sendOk(res, rows[0], 201);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// PUT /api/services/:id — Sửa dịch vụ (ADMIN). Chỉ cần gửi trường muốn sửa.
// body: { name?, price?, unit?, is_active? }
// Đổi giá KHÔNG ảnh hưởng hóa đơn cũ vì booking_services đã lưu total_price lúc thêm.
exports.updateService = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã dịch vụ không hợp lệ');

  const body = req.body || {};
  if (body.name !== undefined && !isNonEmptyString(body.name)) {
    return sendError(res, 400, 'Tên dịch vụ không được để trống');
  }
  if (body.unit !== undefined && !isNonEmptyString(body.unit)) {
    return sendError(res, 400, 'Đơn vị tính không được để trống');
  }
  const price = body.price === undefined ? null : toNonNegativeInt(body.price);
  if (body.price !== undefined && price === null) {
    return sendError(res, 400, 'Giá dịch vụ phải là số nguyên >= 0 (VND)');
  }
  if (body.is_active !== undefined && typeof body.is_active !== 'boolean') {
    return sendError(res, 400, 'is_active phải là true hoặc false');
  }

  try {
    const { rows } = await db.query(
      `UPDATE services
          SET name      = COALESCE($1, name),
              price     = COALESCE($2, price),
              unit      = COALESCE($3, unit),
              is_active = COALESCE($4, is_active)
        WHERE id = $5
        RETURNING id, name, price, unit, is_active`,
      [body.name?.trim() ?? null, price, body.unit?.trim() ?? null, body.is_active ?? null, id]
    );
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy dịch vụ');
    return sendOk(res, rows[0]);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// DELETE /api/services/:id — Xóa dịch vụ (ADMIN)
// Dịch vụ đã từng có trong booking_services → không xóa hẳn mà chuyển is_active = false,
// để hóa đơn cũ vẫn hiện đúng tên dịch vụ.
exports.deleteService = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã dịch vụ không hợp lệ');

  try {
    const { rows } = await db.query('DELETE FROM services WHERE id = $1 RETURNING id, name', [id]);
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy dịch vụ');
    return sendOk(res, { id, deleted: true, message: `Đã xóa dịch vụ ${rows[0].name}` });
  } catch (err) {
    if (!isReferencedError(err)) return handleDbError(res, err);
    try {
      const { rows } = await db.query(
        'UPDATE services SET is_active = FALSE WHERE id = $1 RETURNING id, name, price, unit, is_active',
        [id]
      );
      return sendOk(res, {
        ...rows[0],
        deleted: false,
        message: 'Dịch vụ đã có trong đơn đặt phòng nên được chuyển sang "ngừng cung cấp" thay vì xóa',
      });
    } catch (err2) {
      return handleDbError(res, err2);
    }
  }
};
