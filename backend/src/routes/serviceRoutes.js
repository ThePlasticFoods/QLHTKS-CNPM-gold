// API Dịch vụ — Nguyễn Chí Bảo      Mount: app.use('/api/services', require('./routes/serviceRoutes'))
const express = require('express');
const ctrl = require('../controllers/serviceController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Công khai
router.get('/', ctrl.getAllServices);
router.get('/:id', ctrl.getServiceById);

// Chỉ quản trị thêm / sửa / xóa
router.post('/', verifyToken, authorizeRoles('ADMIN'), ctrl.createService);
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), ctrl.updateService);
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), ctrl.deleteService);

module.exports = router;
