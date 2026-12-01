// =============================================================================
//  API Loại phòng — Nguyễn Chí Bảo
//  Mount: app.use('/api/room-types', require('./routes/roomTypeRoutes'))
//
//  Mỗi loại phòng trả về: { id, name, base_price, capacity, description, image_url, total_rooms }
//  (frontend dùng: staff-rooms.html, staff-bookings.html)
// =============================================================================

const db = require('../config/db');
const {
  sendOk, sendError, handleDbError, toPositiveInt, isNonEmptyString,
} = require('../utils/helpers');

const SELECT_ROOM_TYPES = `
  SELECT rt.id, rt.name, rt.base_price, rt.capacity, rt.description, rt.image_url,
         COUNT(r.id)::int AS total_rooms
    FROM room_types rt
    LEFT JOIN rooms r ON r.room_type_id = rt.id`;

// GET /api/room-types — Danh sách loại phòng (công khai), rẻ → đắt
exports.getAllRoomTypes = async (req, res) => {
  try {
    const { rows } = await db.query(
      `${SELECT_ROOM_TYPES}
       GROUP BY rt.id
       ORDER BY rt.base_price, rt.id`
    );
    return sendOk(res, rows);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// GET /api/room-types/:id — Chi tiết 1 loại phòng (công khai)
exports.getRoomTypeById = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã loại phòng không hợp lệ');

  try {
    const { rows } = await db.query(
      `${SELECT_ROOM_TYPES}
       WHERE rt.id = $1
       GROUP BY rt.id`,
      [id]
    );
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy loại phòng');
    return sendOk(res, rows[0]);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// POST /api/room-types — Thêm loại phòng (ADMIN)
// body: { name, base_price, capacity, description?, image_url? }
exports.createRoomType = async (req, res) => {
  const body = req.body || {};
  const basePrice = toPositiveInt(body.base_price);
  const capacity = toPositiveInt(body.capacity);

  if (!isNonEmptyString(body.name)) return sendError(res, 400, 'Tên loại phòng không được để trống');
  if (!basePrice) return sendError(res, 400, 'Giá/đêm (base_price) phải là số nguyên dương (VND)');
  if (!capacity) return sendError(res, 400, 'Sức chứa (capacity) phải là số nguyên dương');

  try {
    const { rows } = await db.query(
      `INSERT INTO room_types (name, base_price, capacity, description, image_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [body.name.trim(), basePrice, capacity, body.description ?? null, body.image_url ?? null]
    );
    return sendOk(res, { ...rows[0], total_rooms: 0 }, 201);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// PUT /api/room-types/:id — Sửa loại phòng (ADMIN). Chỉ cần gửi các trường muốn sửa.
exports.updateRoomType = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã loại phòng không hợp lệ');

  const body = req.body || {};
  if (body.name !== undefined && !isNonEmptyString(body.name)) {
    return sendError(res, 400, 'Tên loại phòng không được để trống');
  }
  const basePrice = body.base_price === undefined ? null : toPositiveInt(body.base_price);
  if (body.base_price !== undefined && !basePrice) {
    return sendError(res, 400, 'Giá/đêm (base_price) phải là số nguyên dương (VND)');
  }
  const capacity = body.capacity === undefined ? null : toPositiveInt(body.capacity);
  if (body.capacity !== undefined && !capacity) {
    return sendError(res, 400, 'Sức chứa (capacity) phải là số nguyên dương');
  }

  try {
    const { rows } = await db.query(
      `UPDATE room_types
          SET name        = COALESCE($1, name),
              base_price  = COALESCE($2, base_price),
              capacity    = COALESCE($3, capacity),
              description = COALESCE($4, description),
              image_url   = COALESCE($5, image_url)
        WHERE id = $6
        RETURNING *`,
      [body.name?.trim() ?? null, basePrice, capacity, body.description ?? null, body.image_url ?? null, id]
    );
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy loại phòng');
    return sendOk(res, rows[0]);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// DELETE /api/room-types/:id — Xóa loại phòng (ADMIN)
// Không xóa được nếu còn phòng hoặc đơn đặt phòng thuộc loại này (khóa ngoại RESTRICT).
exports.deleteRoomType = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã loại phòng không hợp lệ');

  try {
    const { rows } = await db.query('DELETE FROM room_types WHERE id = $1 RETURNING id, name', [id]);
    if (!rows.length) return sendError(res, 404, 'Không tìm thấy loại phòng');
    return sendOk(res, { id, message: `Đã xóa loại phòng ${rows[0].name}` });
  } catch (err) {
    return handleDbError(res, err, 'Loại phòng đang có phòng hoặc đơn đặt phòng, không thể xóa');
  }
};
