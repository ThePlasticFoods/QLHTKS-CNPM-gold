/* ==========================================================================
   src/routes/index.js - Gom tat ca router, moi nhanh duoc gan duoi tien to /api
   Moi thanh vien BE tao file <ten>.routes.js rieng roi them 1 dong router.use() o day
   (it dung cham file cua nhau -> it conflict khi merge).
   ========================================================================== */
const { Router } = require('express');
const { searchAvailability } = require('../controllers/booking.controller');

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// --- Dan (BE Lead) ---
router.use('/auth', require('./auth.routes'));
router.get('/availability', searchAvailability); // cong khai: tim phong trong
router.use('/bookings', require('./booking.routes'));

// --- Bao (DB & BE): /rooms, /room-types, /services, /housekeeping ---
router.use('/rooms', require('./roomRoutes'));
router.use('/room-types', require('./roomTypeRoutes'));
router.use('/services', require('./serviceRoutes'));
router.use('/housekeeping', require('./housekeepingRoutes'));

// --- Duong (BE & QA): /admin/users, /service-usages, /invoices, /reports ---
router.use('/admin', require('./admin.routes'));
router.use('/service-usages', require('./serviceUsage.routes'));
router.use('/invoices', require('./invoice.routes'));
router.use('/reports', require('./report.routes'));

module.exports = router;
