const { Router } = require('express');
const booking = require('../controllers/booking.controller');
const serviceUsage = require('../controllers/serviceUsage.controller');
const invoice = require('../controllers/invoice.controller');
const { verifyToken, requireRole, ROLES } = require('../middleware/auth');

const { CUSTOMER, RECEPTIONIST, ADMIN } = ROLES;
const router = Router();

// Moi API don dat phong deu can dang nhap; nhan vien don phong khong dung den don dat phong
router.use(verifyToken);

router.get('/', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.listBookings);
router.post('/', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.createBooking);
router.get('/:id', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.getBooking);

router.post('/:id/cancel', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), booking.cancelBooking);
router.post('/:id/confirm', requireRole(RECEPTIONIST, ADMIN), booking.confirmBooking);
router.post('/:id/check-in', requireRole(RECEPTIONIST, ADMIN), booking.checkIn);
router.post('/:id/check-out', requireRole(RECEPTIONIST, ADMIN), booking.checkOut);
router.post('/:id/services', requireRole(RECEPTIONIST, ADMIN), serviceUsage.createServiceUsageForBooking);
router.get('/:id/invoice', requireRole(CUSTOMER, RECEPTIONIST, ADMIN), invoice.getBookingInvoice);

module.exports = router;
