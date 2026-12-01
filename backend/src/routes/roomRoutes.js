// API Phòng & Sơ đồ trạng thái phòng — Nguyễn Chí Bảo      Mount: app.use('/api/rooms', require('./routes/roomRoutes'))
const express = require('express');
const ctrl = require('../controllers/roomController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken); // mọi API phòng đều cần đăng nhập (có khách đang ở → có SĐT khách)

// Lễ tân & quản trị xem phòng
router.get('/', authorizeRoles('RECEPTIONIST', 'ADMIN'), ctrl.getAllRooms);
router.get('/floor-map', authorizeRoles('RECEPTIONIST', 'ADMIN'), ctrl.getFloorMap); // phải đặt TRƯỚC '/:id'
router.get('/:id', authorizeRoles('RECEPTIONIST', 'ADMIN'), ctrl.getRoomById);

// Chỉ quản trị thêm / sửa / đổi trạng thái / xóa
router.post('/', authorizeRoles('ADMIN'), ctrl.createRoom);
router.put('/:id', authorizeRoles('ADMIN'), ctrl.updateRoom);
router.patch('/:id/status', authorizeRoles('ADMIN'), ctrl.updateRoomStatus);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.deleteRoom);

module.exports = router;
