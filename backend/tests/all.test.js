/* ==========================================================================
   tests/all.test.js - Diem chay chung: cac bo test API dung chung database hotel_test
   nen phai chay TUAN TU trong 1 tien trinh (chay song song se reset DB cua nhau).
   Them bo test moi: tao tests/<ten>.spec.js roi require o duoi.
   ========================================================================== */
const { after } = require('node:test');
const { db } = require('./helpers');

require('./dates.spec');
require('./auth.spec');
require('./booking.spec');
require('./invoices-reports.spec');

after(() => db.pool.end());
