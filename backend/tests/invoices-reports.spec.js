const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { app, db, request, resetDatabase, loginAs } = require('./helpers');

describe('Duong Backend APIs (Invoices, Reports, Service Usages, Admin)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('Chan truy cap trai phep (401 / 403) cho Invoices, Reports, Service Usages va Admin', async () => {
    assert.equal((await request(app).get('/api/invoices')).status, 401);
    assert.equal((await request(app).get('/api/reports/revenue')).status, 401);
    assert.equal((await request(app).get('/api/service-usages')).status, 401);
    assert.equal((await request(app).get('/api/admin/users')).status, 401);

    const customerToken = await loginAs('customer@test.com');
    assert.equal(
      (await request(app).get('/api/admin/users').set('Authorization', `Bearer ${customerToken}`)).status,
      403
    );
    assert.equal(
      (
        await request(app)
          .post('/api/service-usages')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({ booking_id: 1, service_id: 1, quantity: 1 })
      ).status,
      403
    );
  });

  it('Invoices & Reports: danh sach hoa don va thong ke doanh thu / cong suat / dich vu', async () => {
    const adminToken = await loginAs('admin@test.com');

    const invoicesRes = await request(app)
      .get('/api/invoices')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(invoicesRes.status, 200);
    assert.ok(Array.isArray(invoicesRes.body?.data));
    assert.ok(invoicesRes.body.data.length >= 6);

    const revDefault = await request(app)
      .get('/api/reports/revenue')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(revDefault.status, 200);
    assert.equal(revDefault.body.summary.paid_invoices, 6);
    assert.equal(revDefault.body.summary.total_revenue, 20340000);
    assert.equal(
      revDefault.body.summary.room_revenue + revDefault.body.summary.service_revenue,
      revDefault.body.summary.total_revenue
    );

    const revByMonth = await request(app)
      .get('/api/reports/revenue?group_by=month')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(revByMonth.status, 200);
    assert.ok(Array.isArray(revByMonth.body.breakdown));
    assert.ok(revByMonth.body.breakdown.length >= 1);

    const revInvalidDate = await request(app)
      .get('/api/reports/revenue?from=2026-99-99')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(revInvalidDate.status, 400);

    const occRes = await request(app)
      .get('/api/reports/occupancy')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(occRes.status, 200);
    assert.equal(occRes.body.rooms.total_rooms, 15);
    assert.equal(occRes.body.bookings.total_bookings, 13);
    assert.ok(Array.isArray(occRes.body.by_room_type));

    const svcRes = await request(app)
      .get('/api/reports/services')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(svcRes.status, 200);
    assert.equal(svcRes.body.summary.total_usage_count, 8);
    assert.equal(svcRes.body.summary.total_service_revenue, 2610000);
    assert.ok(Array.isArray(svcRes.body.data));
  });

  it('Admin duyet / tu choi tai khoan nhan vien va validate input', async () => {
    const adminToken = await loginAs('admin@test.com');

    const pendingRes = await request(app)
      .get('/api/admin/users?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(pendingRes.status, 200);
    assert.ok(Array.isArray(pendingRes.body?.data));

    if (pendingRes.body.data.length > 0) {
      const targetUser = pendingRes.body.data[0];
      const approveRes = await request(app)
        .patch(`/api/admin/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'ACTIVE' });
      assert.equal(approveRes.status, 200);
      assert.equal(approveRes.body.data.status, 'ACTIVE');
    }

    const invalidStatusRes = await request(app)
      .patch('/api/admin/users/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'UNKNOWN_STATUS' });
    assert.equal(invalidStatusRes.status, 400);

    const notFoundRes = await request(app)
      .patch('/api/admin/users/999999/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED' });
    assert.equal(notFoundRes.status, 404);
  });

  it('Service Usages: them, xem theo booking_id, xoa va chan input/trang thai sai', async () => {
    const adminToken = await loginAs('admin@test.com');

    const activeBookingRes = await db.query(
      `SELECT id FROM bookings WHERE status NOT IN ('CANCELLED', 'CHECKED_OUT') ORDER BY id ASC LIMIT 1`
    );
    const activeServiceRes = await db.query(
      `SELECT id, price FROM services WHERE is_active = true ORDER BY id ASC LIMIT 1`
    );

    if (activeBookingRes.rows[0] && activeServiceRes.rows[0]) {
      const bookingId = activeBookingRes.rows[0].id;
      const serviceId = activeServiceRes.rows[0].id;
      const unitPrice = Number(activeServiceRes.rows[0].price);

      const createRes = await request(app)
        .post('/api/service-usages')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ booking_id: bookingId, service_id: serviceId, quantity: 2 });
      assert.equal(createRes.status, 201);
      assert.equal(createRes.body.data.total_price, unitPrice * 2);

      const createdId = createRes.body.data.id;
      const listRes = await request(app)
        .get(`/api/service-usages?booking_id=${bookingId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(listRes.status, 200);
      assert.ok(listRes.body.data.some((item) => item.id === createdId));

      const deleteRes = await request(app)
        .delete(`/api/service-usages/${createdId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(deleteRes.status, 200);
    }

    const badQtyRes = await request(app)
      .post('/api/service-usages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ booking_id: 1, service_id: 1, quantity: 0 });
    assert.equal(badQtyRes.status, 400);
  });

  it('Frontend-aligned endpoints: admin status=ALL, bookings/:id/services, bookings/:id/invoice, POST pay, by_month', async () => {
    const adminToken = await loginAs('admin@test.com');

    const allUsersRes = await request(app)
      .get('/api/admin/users?status=ALL')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allUsersRes.status, 200);
    assert.ok(Array.isArray(allUsersRes.body.users));
    assert.ok(allUsersRes.body.counts && typeof allUsersRes.body.counts.PENDING === 'number');

    const revRes = await request(app)
      .get('/api/reports/revenue')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(revRes.status, 200);
    assert.equal(revRes.body.summary.paid_invoice_count, 6);
    assert.ok(Array.isArray(revRes.body.by_month));

    const checkedInRes = await db.query(`SELECT id FROM bookings WHERE status = 'CHECKED_IN' ORDER BY id ASC LIMIT 1`);
    const svcRes = await db.query(`SELECT id FROM services WHERE is_active = true ORDER BY id ASC LIMIT 1`);
    if (checkedInRes.rows[0] && svcRes.rows[0]) {
      const bookingId = checkedInRes.rows[0].id;
      const addSvc = await request(app)
        .post(`/api/bookings/${bookingId}/services`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ service_id: svcRes.rows[0].id, quantity: 1 });
      assert.equal(addSvc.status, 201);

      const invRes = await request(app)
        .get(`/api/bookings/${bookingId}/invoice`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(invRes.status, 200);
      assert.ok(invRes.body.id && invRes.body.booking && Array.isArray(invRes.body.items));

      const payRes = await request(app)
        .post(`/api/invoices/${invRes.body.id}/pay`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ payment_method: 'CASH' });
      assert.equal(payRes.status, 200);
      assert.equal(payRes.body.payment_status, 'PAID');

      const addAfterPaid = await request(app)
        .post(`/api/bookings/${bookingId}/services`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ service_id: svcRes.rows[0].id, quantity: 1 });
      assert.equal(addAfterPaid.status, 409);

      const delAfterPaid = await request(app)
        .delete(`/api/service-usages/${addSvc.body.data.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(delAfterPaid.status, 409);
    }
  });
});