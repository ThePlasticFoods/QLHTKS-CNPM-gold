const { Router } = require('express');
const ctrl = require('../controllers/invoice.controller');
const { verifyToken, requireRole, ROLES } = require('../middleware/auth');

const router = Router();

router.use(verifyToken);

router.get('/', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN, ROLES.CUSTOMER), ctrl.listInvoices);
router.get('/:id', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN, ROLES.CUSTOMER), ctrl.getInvoiceById);
router.post('/', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), ctrl.createOrRecalculateInvoice);
router.post('/:id/pay', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), ctrl.payInvoice);
router.patch('/:id/pay', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), ctrl.payInvoice);

module.exports = router;