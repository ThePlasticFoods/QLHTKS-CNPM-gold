// API Dọn phòng — Nguyễn Chí Bảo      Mount: app.use('/api/housekeeping', require('./routes/housekeepingRoutes'))
const express = require('express');
const ctrl = require('../controllers/housekeepingController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, authorizeRoles('HOUSEKEEPING', 'ADMIN'));

router.get('/rooms', ctrl.getRoomsToClean);
router.patch('/rooms/:id/status', ctrl.updateCleaningStatus);

module.exports = router;
