// =============================================================================
//  API Dọn phòng (Housekeeping)
//  Mount: app.use('/api/housekeeping', require('./routes/housekeepingRoutes'))
//  Dùng cho trang housekeeping.html (vai trò HOUSEKEEPING).
//
//  Luồng trạng thái phòng:
//    Check-out ............................ OCCUPIED    → CLEANING
//    Dọn xong ........................... CLEANING    → AVAILABLE
//    Phát hiện hỏng khi dọn ............. CLEANING    → MAINTENANCE  (bắt buộc ghi lý do)
//    Sửa xong ........................... MAINTENANCE → AVAILABLE
//    Phòng trống phát hiện hỏng ......... AVAILABLE   → MAINTENANCE  (bắt buộc ghi lý do)
// =============================================================================

const db = require('../config/db');
const { sendOk, sendError, handleDbError, toPositiveInt, isNonEmptyString } = require('../utils/helpers');

// Trạng thái muốn chuyển tới → các trạng thái hiện tại được phép
const ALLOWED_TRANSITIONS = {
  AVAILABLE: ['CLEANING', 'MAINTENANCE'],
  MAINTENANCE: ['CLEANING', 'AVAILABLE'],
};

const STATUS_FILTER = {
  CLEANING: ['CLEANING'],
  MAINTENANCE: ['MAINTENANCE'],
  AVAILABLE: ['AVAILABLE'],
  ALL: ['CLEANING', 'MAINTENANCE', 'AVAILABLE'],
};

const SELECT_HK_ROOMS = `
  SELECT r.id, r.room_number, r.floor, r.room_type_id, r.status, r.note,
         json_build_object('id', rt.id, 'name', rt.name) AS room_type,
         (SELECT MAX(b.check_out_date) FROM bookings b
           WHERE b.room_id = r.id AND b.status = 'CHECKED_OUT') AS last_check_out_date
    FROM rooms r
    JOIN room_types rt ON rt.id = r.room_type_id`;

// GET /api/housekeeping/rooms                    → phòng chờ dọn (CLEANING) — mặc định
// GET /api/housekeeping/rooms?status=MAINTENANCE → phòng đang bảo trì
// GET /api/housekeeping/rooms?status=ALL         → cả hai
// Mỗi phòng: { id, room_number, floor, room_type_id, status, note, room_type: { id, name },
//              last_check_out_date }  — phòng trả sớm nhất xếp lên đầu để dọn trước.
exports.getRoomsToClean = async (req, res) => {
  const status = String(req.query.status || 'CLEANING').toUpperCase();
  if (!STATUS_FILTER[status]) return sendError(res, 400, 'status phải là CLEANING, MAINTENANCE hoặc ALL');

  try {
    const { rows } = await db.query(
      `SELECT * FROM (${SELECT_HK_ROOMS} WHERE r.status = ANY($1::varchar[])) t
        ORDER BY t.status, t.last_check_out_date ASC NULLS LAST, t.floor, t.room_number`,
      [STATUS_FILTER[status]]
    );
    return sendOk(res, rows);
  } catch (err) {
    return handleDbError(res, err);
  }
};

// PATCH /api/housekeeping/rooms/:id/status
// body: { status: 'AVAILABLE' }                           → dọn xong / sửa xong
// body: { status: 'MAINTENANCE', note: 'Vòi sen bị rò' }  → báo bảo trì (bắt buộc có note)
// Trả về phòng sau khi cập nhật + message để hiện toast.
exports.updateCleaningStatus = async (req, res) => {
  const id = toPositiveInt(req.params.id);
  if (!id) return sendError(res, 400, 'Mã phòng không hợp lệ');

  const body = req.body || {};
  const target = body.status ? String(body.status).toUpperCase() : null;
  if (!ALLOWED_TRANSITIONS[target]) return sendError(res, 400, 'status phải là AVAILABLE hoặc MAINTENANCE');
  if (target === 'MAINTENANCE' && !isNonEmptyString(body.note)) {
    return sendError(res, 400, 'Vui lòng ghi lý do bảo trì');
  }
  const note = isNonEmptyString(body.note) ? body.note.trim() : null;

  try {
    // Chỉ cập nhật khi trạng thái hiện tại hợp lệ → 2 nhân viên bấm cùng lúc cũng không sai
    const { rows } = await db.query(
      `UPDATE rooms
          SET status = $1, note = $2
        WHERE id = $3 AND status = ANY($4::varchar[])
        RETURNING id`,
      [target, target === 'MAINTENANCE' ? note : null, id, ALLOWED_TRANSITIONS[target]]
    );

    if (rows.length) {
      const { rows: [room] } = await db.query(`${SELECT_HK_ROOMS} WHERE r.id = $1`, [id]);
      const message = target === 'AVAILABLE'
        ? `Phòng ${room.room_number} đã sẵn sàng đón khách`
        : `Đã báo bảo trì phòng ${room.room_number}`;
      return sendOk(res, { ...room, message });
    }

    const check = await db.query('SELECT room_number, status FROM rooms WHERE id = $1', [id]);
    if (!check.rows.length) return sendError(res, 404, 'Không tìm thấy phòng');
    const { room_number: roomNumber, status: current } = check.rows[0];
    return sendError(res, 409, `Phòng ${roomNumber} đang ở trạng thái ${current}, không thể chuyển sang ${target}`);
  } catch (err) {
    return handleDbError(res, err);
  }
};
