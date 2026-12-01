// =============================================================================
//  Tiện ích dùng chung cho các controller — Nguyễn Chí Bảo
//
//  Định dạng phản hồi theo đúng js/api.js của frontend (Trung):
//    - Thành công : trả THẲNG dữ liệu JSON (mảng hoặc object), không bọc { success, data }
//    - Thất bại   : mã HTTP 4xx/5xx + { message: '...' }  → api() đọc data.message để hiện toast
// =============================================================================

/** Trả dữ liệu thành công (mặc định 200). */
const sendOk = (res, data, status = 200) => res.status(status).json(data);

/** Trả lỗi kèm thông báo tiếng Việt. */
const sendError = (res, status, message) => res.status(status).json({ message });

// Thông báo thân thiện cho các ràng buộc UNIQUE trong schema.sql
const UNIQUE_MESSAGES = {
  users_email_key: 'Email đã được sử dụng',
  room_types_name_key: 'Tên loại phòng đã tồn tại',
  rooms_room_number_key: 'Số phòng đã tồn tại',
  services_name_key: 'Tên dịch vụ đã tồn tại',
  invoices_booking_id_key: 'Đơn đặt phòng này đã có hóa đơn',
  uq_bookings_room_checked_in: 'Phòng này đang có khách ở',
};

// Thông báo thân thiện cho các ràng buộc CHECK trong schema.sql
const CHECK_MESSAGES = {
  chk_room_types_price: 'Giá phòng phải lớn hơn 0',
  chk_room_types_capacity: 'Sức chứa phải lớn hơn 0',
  chk_rooms_floor: 'Tầng phải từ 1 trở lên',
  chk_rooms_status: 'Trạng thái phòng không hợp lệ',
  chk_services_price: 'Giá dịch vụ không được âm',
  chk_bookings_dates: 'Ngày trả phòng phải sau ngày nhận phòng',
  chk_bookings_guests: 'Số khách phải lớn hơn 0',
  chk_invoices_method: 'Phương thức thanh toán không hợp lệ (CASH hoặc TRANSFER)',
};

/**
 * Chuyển lỗi PostgreSQL (thư viện pg) thành phản hồi HTTP dễ hiểu.
 * Mã lỗi: https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
function handleDbError(res, err, fkMessage = 'Dữ liệu đang được sử dụng ở nơi khác, không thể thực hiện') {
  switch (err.code) {
    case '23505': // unique_violation
      return sendError(res, 409, UNIQUE_MESSAGES[err.constraint] || 'Dữ liệu bị trùng');
    case '23503': // foreign_key_violation
    case '23001': // restrict_violation — PostgreSQL 18+ báo mã này cho khóa ngoại ON DELETE RESTRICT
      return sendError(res, 409, fkMessage);
    case '23514': // check_violation
      return sendError(res, 400, CHECK_MESSAGES[err.constraint] || 'Dữ liệu không hợp lệ');
    case '23502': // not_null_violation
      return sendError(res, 400, `Thiếu thông tin bắt buộc${err.column ? `: ${err.column}` : ''}`);
    case '22P02': // invalid_text_representation (chữ ở chỗ cần số)
    case '22003': // numeric_value_out_of_range
      return sendError(res, 400, 'Định dạng dữ liệu không hợp lệ');
    default:
      console.error('[DB ERROR]', err);
      return sendError(res, 500, 'Lỗi máy chủ, vui lòng thử lại sau');
  }
}

/**
 * Lỗi "dòng đang được bảng khác tham chiếu" khi xóa.
 * PostgreSQL <= 17 trả 23503; từ bản 18, khóa ngoại ON DELETE RESTRICT trả 23001.
 */
const isReferencedError = (err) => err && (err.code === '23503' || err.code === '23001');

/** Số nguyên dương, hoặc null nếu không hợp lệ. */
function toPositiveInt(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Số nguyên >= 0, hoặc null nếu không hợp lệ. */
function toNonNegativeInt(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/** Chuỗi khác rỗng sau khi cắt khoảng trắng. */
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

module.exports = {
  sendOk,
  sendError,
  handleDbError,
  isReferencedError,
  toPositiveInt,
  toNonNegativeInt,
  isNonEmptyString,
};
