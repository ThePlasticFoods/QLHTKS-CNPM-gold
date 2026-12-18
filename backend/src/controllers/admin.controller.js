const db = require('../config/db');
const AppError = require('../utils/AppError');

const ALLOWED_STATUSES = new Set(['ACTIVE', 'PENDING', 'REJECTED']);
const ALLOWED_ROLES = new Set(['CUSTOMER', 'RECEPTIONIST', 'HOUSEKEEPING', 'ADMIN']);

// GET /api/admin/users?status=PENDING
async function listUsers(req, res, next) {
  try {
    const { status, role } = req.query;
    const conditions = [];
    const params = [];

    if (status && String(status).toUpperCase() !== 'ALL') {
      const normalizedStatus = String(status).toUpperCase();
      if (!ALLOWED_STATUSES.has(normalizedStatus)) {
        throw new AppError(400, 'Trạng thái lọc không hợp lệ');
      }
      params.push(normalizedStatus);
      conditions.push(`status = $${params.length}`);
    }

    if (role && String(role).toUpperCase() !== 'ALL') {
      const normalizedRole = String(role).toUpperCase();
      if (!ALLOWED_ROLES.has(normalizedRole)) {
        throw new AppError(400, 'Vai trò lọc không hợp lệ');
      }
      params.push(normalizedRole);
      conditions.push(`role = $${params.length}`);
    } else if (!role) {
      // Mac dinh trang duyet nhan vien chi hien thi nhan vien van hanh
      conditions.push(`role IN ('RECEPTIONIST', 'HOUSEKEEPING')`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [{ rows }, countsRes] = await Promise.all([
      db.query(
        `SELECT id, full_name, email, phone, role, status, created_at
         FROM users
         ${whereClause}
         ORDER BY created_at DESC, id DESC`,
        params
      ),
      db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
           COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active,
           COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected,
           COUNT(*)::int AS total
         FROM users
         WHERE role IN ('RECEPTIONIST', 'HOUSEKEEPING')`
      ),
    ]);

    const c = countsRes.rows[0] || {};
    res.json({
      users: rows,
      counts: {
        PENDING: Number(c.pending || 0),
        ACTIVE: Number(c.active || 0),
        REJECTED: Number(c.rejected || 0),
        ALL: Number(c.total || 0),
      },
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/users/:id/status  { status: 'ACTIVE' | 'REJECTED', role?: '...' }
async function updateUserStatus(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(400, 'ID người dùng không hợp lệ');
    }

    const nextStatus = String(req.body.status || '').toUpperCase();
    if (!['ACTIVE', 'REJECTED', 'PENDING'].includes(nextStatus)) {
      throw new AppError(400, 'Trạng thái cập nhật phải là ACTIVE, REJECTED hoặc PENDING');
    }

    const targetRes = await db.query(
      'SELECT id, role, status FROM users WHERE id = $1',
      [userId]
    );
    const target = targetRes.rows[0];
    if (!target) {
      throw new AppError(404, 'Không tìm thấy người dùng');
    }
    if (req.user && Number(req.user.id) === userId) {
      throw new AppError(409, 'Không thể tự thay đổi trạng thái tài khoản của chính mình');
    }
    if (target.role === 'ADMIN' || target.role === 'CUSTOMER') {
      throw new AppError(409, 'Chỉ được duyệt hoặc từ chối tài khoản nhân viên');
    }

    let nextRoleClause = '';
    const params = [nextStatus];

    if (req.body.role) {
      const nextRole = String(req.body.role).toUpperCase();
      if (!['RECEPTIONIST', 'HOUSEKEEPING'].includes(nextRole)) {
        throw new AppError(400, 'Vai trò nhân viên phải là RECEPTIONIST hoặc HOUSEKEEPING');
      }
      params.push(nextRole);
      nextRoleClause = `, role = $${params.length}`;
    }

    params.push(userId);
    const { rows } = await db.query(
      `UPDATE users
       SET status = $1${nextRoleClause}
       WHERE id = $${params.length}
       RETURNING id, full_name, email, phone, role, status, created_at`,
      params
    );

    res.json({
      message: 'Cập nhật trạng thái tài khoản thành công',
      data: rows[0],
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  updateUserStatus,
};