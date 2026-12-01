// API Loại phòng — Nguyễn Chí Bảo      Mount: app.use('/api/room-types', require('./routes/roomTypeRoutes'))
const express = require('express');
const ctrl = require('../controllers/roomTypeController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Công khai: khách chưa đăng nhập vẫn xem được loại phòng
router.get('/', ctrl.getAllRoomTypes);
router.get('/:id', ctrl.getRoomTypeById);

// Chỉ quản trị thêm / sửa / xóa
router.post('/', verifyToken, authorizeRoles('ADMIN'), ctrl.createRoomType);
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), ctrl.updateRoomType);
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), ctrl.deleteRoomType);

module.exports = router;
