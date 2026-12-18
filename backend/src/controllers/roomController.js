// =============================================================================
//  API Phòng & Sơ đồ trạng thái phòng
//  Mount: app.use('/api/rooms', require('./routes/roomRoutes'))
//
//  Trạng thái phòng: AVAILABLE | OCCUPIED | CLEANING | MAINTENANCE
//    - OCCUPIED chỉ được đặt qua Check-in và chỉ thoát ra qua Check-out.
//
//  Mỗi phòng trả về đúng dạng frontend (staff-rooms.html, staff-bookings.html) đang dùng:
//  {
//    id, room_number, floor, room_type_id, status, note,
//    room_type:       { id, name, base_price, capacity, description, image_url },
//    current_booking: { id, customer_id, customer_name, customer_phone,
//                       check_in_date, check_out_date, guest_count }  | null
//  }
//  current_booking chỉ có khi phòng đang có đơn CHECKED_IN; tên/SĐT khách lấy từ bảng users.
// =============================================================================

const db = require('../config/db');
const {
  sendOk, sendError, handleDbError, toPositiveInt, isNonEmptyString,
} = require('../utils/helpers');

const ROOM_STATUSES = ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'];

const SELECT_ROOMS = `
  SELECT r.id, r.room_number, r.floor, r.room_type_id, r.status, r.note,
         json_build_object(
           'id', rt.id, 'name', rt.name, 'base_price', rt.base_price, 'capacity', rt.capacity,
           'description', rt.description, 'image_url', rt.image_url
         ) AS room_type,
         CASE WHEN b.id IS NULL THEN NULL ELSE json_build_object(
           'id', b.id, 'customer_id', u.id, 'customer_name', u.full_name, 'customer_phone', u.phone,
           'check_in_date', b.check_in_date, 'check_out_date', b.check_out_date,
           'guest_count', b.guest_count
         ) END AS current_booking
    FROM rooms r
    JOIN room_types rt ON rt.id = r.room_type_id
    LEFT JOIN bookings b ON b.room_id = r.id AND b.status = 'CHECKED_IN'
    LEFT JOIN users u    ON u.id = b.customer_id`;

const ORDER_ROOMS = 'ORDER BY r.floor, LENGTH(r.room_number), r.room_number';

/** Lấy 1 phòng theo id (đủ room_type và current_booking), null nếu không có. */
async function findRoom(id) {
  const { rows } = await db.query(`${SELECT_ROOMS} WHERE r.id = $1`, [id]);
  return rows[0] || null;
}

/** Đọc bộ lọc ?floor=&status=&room_type_id= thành mệnh đề WHERE. */
function buildFilters(query) {
  const where = [];
  const params = [];

  if (query.floor !== undefined) {
    const floor = toPositiveInt(query.floor);
    if (!floor) return { error: 'floor phải là số nguyên dương' };
    params.push(floor);
    where.push(`r.floor = $${params.length}`);
  }
  if (query.status !== undefined && String(query.status).toUpperCase() !== 'ALL') {
    const status = String(query.status).toUpperCase();
    if (!ROOM_STATUSES.includes(status)) return { error: `status phải là một trong: ${ROOM_STATUSES.join(', ')}` };
    params.push(status);
    where.push(`r.status = $${params.length}`);
  }
  if (query.room_type_id !== undefined) {
    const typeId = toPositiveInt(query.room_type_id);
    if (!typeId) return { error: 'room_type_id không hợp lệ' };
    params.push(typeId);
    where.push(`r.room_type_id = $${params.length}`);
  }
  return { whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

// GET /api/rooms?floor=&status=&room_type_id= — Danh sách phòng (RECEPTIONIST, ADMIN)
// Không gửi bộ lọc → trả cả 15 phòng, sắp theo tầng rồi số phòng.
exports.getAllRooms = async (req, res) => {
  const { whereSql, params, error } = buildFilters(req.query);
  if (error) return sendError(res, 400, error);

  try {
    const { rows } = await db.query(`${SELECT_ROOMS} ${whereSql} ${ORDER_ROOMS}`, params);
    return sendOk(res, rows);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// GET /api/rooms/floor-map — Sơ đồ trạng thái phòng đã nhóm sẵn theo tầng (RECEPTIONIST, ADMIN)
// { summary: { AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, total },
//   floors:  [ { floor: 1, available: 3, rooms: [ ...phòng như GET /api/rooms ] }, ... ] }
exports.getFloorMap = async (req, res) => {
  try {
    const { rows } = await db.query(`${SELECT_ROOMS} ${ORDER_ROOMS}`);

    const summary = { AVAILABLE: 0, OCCUPIED: 0, CLEANING: 0, MAINTENANCE: 0, total: rows.length };
    const floorsMap = new Map();
    for (const room of rows) {
      summary[room.status] += 1;
      if (!floorsMap.has(room.floor)) floorsMap.set(room.floor, []);
      floorsMap.get(room.floor).push(room);
    }
    const floors = [...floorsMap.entries()].map(([floor, rooms]) => ({
      floor,
      available: rooms.filter((r) => r.status === 'AVAILABLE').length,
      rooms,
    }));

    return sendOk(res, { summary, floors });
  } catch (err) {
    return handleDbError(res, err);
  }
};

// GET /api/rooms/:id — Chi tiết 1 phòng (RECEPTIONIST, ADMIN)
exports.getRoomById = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã phòng không hợp lệ');

  try {
    const room = await findRoom(id);
    if (!room) return sendError(res, 404, 'Không tìm thấy phòng');
    return sendOk(res, room);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// POST /api/rooms — Thêm phòng (ADMIN)
// body: { room_number, floor, room_type_id, status?: 'AVAILABLE'|'MAINTENANCE', note? }
exports.createRoom = async (req, res) => {
  const body = req.body || {};
  const floor = toPositiveInt(body.floor);
  const roomTypeId = toPositiveInt(body.room_type_id);
  const status = body.status ? String(body.status).toUpperCase() : 'AVAILABLE';
  const roomNumber = body.room_number === undefined || body.room_number === null ? '' : String(body.room_number).trim();

  if (!roomNumber) return sendError(res, 400, 'Số phòng không được để trống');
  if (!floor) return sendError(res, 400, 'Tầng phải là số nguyên dương');
  if (!roomTypeId) return sendError(res, 400, 'Vui lòng chọn loại phòng (room_type_id)');
  if (!['AVAILABLE', 'MAINTENANCE'].includes(status)) {
    return sendError(res, 400, 'Phòng mới chỉ được ở trạng thái AVAILABLE hoặc MAINTENANCE');
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO rooms (room_number, floor, room_type_id, status, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [roomNumber, floor, roomTypeId, status, isNonEmptyString(body.note) ? body.note.trim() : null]
    );
    return sendOk(res, await findRoom(rows[0].id), 201);
  } catch (err) {
    return handleDbError(res, err, 'Loại phòng không tồn tại');
  }
};

// PUT /api/rooms/:id — Sửa thông tin phòng (ADMIN): room_number, floor, room_type_id, note
// Đổi trạng thái thì dùng PATCH /api/rooms/:id/status.
exports.updateRoom = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã phòng không hợp lệ');

  const body = req.body || {};
  const roomNumber = body.room_number === undefined ? null : String(body.room_number ?? '').trim();
  if (roomNumber === '') return sendError(res, 400, 'Số phòng không được để trống');
  const floor = body.floor === undefined ? null : toPositiveInt(body.floor);
  if (body.floor !== undefined && !floor) return sendError(res, 400, 'Tầng phải là số nguyên dương');
  const roomTypeId = body.room_type_id === undefined ? null : toPositiveInt(body.room_type_id);
  if (body.room_type_id !== undefined && !roomTypeId) return sendError(res, 400, 'room_type_id không hợp lệ');

  try {
    const existingRes = await db.query(
      'SELECT id, room_number, room_type_id, status FROM rooms WHERE id = $1',
      [id]
    );
    const existing = existingRes.rows[0];
    if (!existing) return sendError(res, 404, 'Không tìm thấy phòng');
    if (existing.status === 'OCCUPIED' && roomTypeId !== null && roomTypeId !== existing.room_type_id) {
      return sendError(res, 409, `Phòng ${existing.room_number} đang có khách, không thể đổi loại phòng`);
    }

    await db.query(
      `UPDATE rooms
          SET room_number  = COALESCE($1, room_number),
              floor        = COALESCE($2, floor),
              room_type_id = COALESCE($3, room_type_id),
              note         = COALESCE($4, note)
        WHERE id = $5`,
      [roomNumber, floor, roomTypeId, body.note ?? null, id]
    );
    return sendOk(res, await findRoom(id));
  } catch (err) {
    return handleDbError(res, err, 'Loại phòng không tồn tại');
  }
};

// PATCH /api/rooms/:id/status — Admin đổi trạng thái thủ công
// body: { status: 'AVAILABLE'|'CLEANING'|'MAINTENANCE', note? }
// Không được đặt OCCUPIED, không được đổi phòng đang OCCUPIED (phải qua check-in / check-out).
exports.updateRoomStatus = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã phòng không hợp lệ');

  const body = req.body || {};
  const status = body.status ? String(body.status).toUpperCase() : null;
  if (!['AVAILABLE', 'CLEANING', 'MAINTENANCE'].includes(status)) {
    return sendError(res, 400, 'status phải là AVAILABLE, CLEANING hoặc MAINTENANCE');
  }
  // MAINTENANCE: có gửi note thì ghi, không thì giữ lý do cũ.
  // AVAILABLE / CLEANING: hết bảo trì → ghi note mới nếu có, không thì xóa lý do cũ.
  const newNote = isNonEmptyString(body.note) ? body.note.trim() : null;

  try {
    const { rows } = await db.query(
      `UPDATE rooms
          SET status = $1::varchar,
              note   = CASE WHEN $1::varchar = 'MAINTENANCE' THEN COALESCE($2::text, note) ELSE $2::text END
        WHERE id = $3 AND status <> 'OCCUPIED'
        RETURNING id`,
      [status, newNote, id]
    );
    if (rows.length) return sendOk(res, await findRoom(id));

    const check = await db.query('SELECT room_number FROM rooms WHERE id = $1', [id]);
    if (!check.rows.length) return sendError(res, 404, 'Không tìm thấy phòng');
    return sendError(res, 409, `Phòng ${check.rows[0].room_number} đang có khách, chỉ thay đổi được qua Check-out`);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// DELETE /api/rooms/:id — Xóa phòng (ADMIN)
// Không xóa phòng đang có khách, hoặc phòng đã có lịch sử đặt phòng (khóa ngoại RESTRICT).
exports.deleteRoom = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã phòng không hợp lệ');

  try {
    const { rows } = await db.query(
      `DELETE FROM rooms WHERE id = $1 AND status <> 'OCCUPIED' RETURNING id, room_number`,
      [id]
    );
    if (rows.length) return sendOk(res, { id, message: `Đã xóa phòng ${rows[0].room_number}` });

    const check = await db.query('SELECT room_number FROM rooms WHERE id = $1', [id]);
    if (!check.rows.length) return sendError(res, 404, 'Không tìm thấy phòng');
    return sendError(res, 409, `Phòng ${check.rows[0].room_number} đang có khách, không thể xóa`);
  } catch (err) {
    return handleDbError(res, err, 'Phòng đã có lịch sử đặt phòng, không thể xóa (hãy chuyển sang MAINTENANCE)');
  }
};
