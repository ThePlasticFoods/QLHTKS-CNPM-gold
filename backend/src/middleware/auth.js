/* ==========================================================================
   src/middleware/auth.js - Xac thuc JWT & phan quyen theo role
   Cach dung trong routes:
     router.get('/x', verifyToken, requireRole('ADMIN'), controller.x)
   ========================================================================== */
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const AppError = require('../utils/AppError');

const ROLES = Object.freeze({
  CUSTOMER: 'CUSTOMER',
  RECEPTIONIST: 'RECEPTIONIST',
  HOUSEKEEPING: 'HOUSEKEEPING',
  ADMIN: 'ADMIN',
});

/**
 * Doc header "Authorization: Bearer <token>", giai ma token, gan req.user.
 * Doc lai user tu DB moi request (them 1 truy van nho) de:
 *  - Tai khoan bi Admin tu choi / doi role sau khi dang nhap thi token cu mat hieu luc ngay,
 *    khong phai cho token het han.
 */
async function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Bạn chưa đăng nhập');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn, vui lòng đăng nhập lại');
  }

  const { rows } = await db.query(
    'SELECT id, full_name, email, phone, role, status FROM users WHERE id = $1',
    [payload.id]
  );
  const user = rows[0];
  if (!user || user.status !== 'ACTIVE') {
    throw new AppError(401, 'Tài khoản không còn hiệu lực, vui lòng đăng nhập lại');
  }

  req.user = user;
  next();
}

/**
 * Chi cho phep cac role trong danh sach. Phai dat SAU verifyToken.
 * 401 = chua biet ban la ai; 403 = biet ban la ai nhung khong du quyen.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) throw new AppError(401, 'Bạn chưa đăng nhập');
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, 'Bạn không có quyền thực hiện chức năng này');
    }
    next();
  };
}

// authorizeRoles = ten khac cua requireRole (routes cua Bao dung ten nay)
const authorizeRoles = requireRole;

module.exports = { verifyToken, requireRole, authorizeRoles, ROLES };
