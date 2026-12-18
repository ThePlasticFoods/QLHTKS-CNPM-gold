const db = require('../config/db');
const AppError = require('../utils/AppError');

function validateDateRange(from, to) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (from !== undefined && from !== '' && !dateRegex.test(String(from))) {
    throw new AppError(400, 'from phải có định dạng YYYY-MM-DD');
  }
  if (to !== undefined && to !== '' && !dateRegex.test(String(to))) {
    throw new AppError(400, 'to phải có định dạng YYYY-MM-DD');
  }
  if (from && to && String(from) > String(to)) {
    throw new AppError(400, 'from không được lớn hơn to');
  }
}

async function getRevenueReport(req, res) {
  const { from, to, group_by = 'day' } = req.query;
  validateDateRange(from, to);

  if (!['day', 'month'].includes(group_by)) {
    throw new AppError(400, 'group_by phải là day hoặc month');
  }

  const params = [];
  const conditions = [`i.payment_status = 'PAID'`];

  if (from) {
    params.push(from);
    conditions.push(`COALESCE(i.paid_at::date, b.check_out_date) >= $${params.length}::date`);
  }
  if (to) {
    params.push(to);
    conditions.push(`COALESCE(i.paid_at::date, b.check_out_date) <= $${params.length}::date`);
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const periodExpr =
    group_by === 'month'
      ? `TO_CHAR(COALESCE(i.paid_at::date, b.check_out_date), 'YYYY-MM')`
      : `TO_CHAR(COALESCE(i.paid_at::date, b.check_out_date), 'YYYY-MM-DD')`;

  const summaryRes = await db.query(
    `SELECT
       COUNT(*)::int AS paid_invoices,
       COALESCE(SUM(i.room_charge), 0)::bigint AS room_revenue,
       COALESCE(SUM(i.service_charge), 0)::bigint AS service_revenue,
       COALESCE(SUM(i.total_amount), 0)::bigint AS total_revenue,
       COALESCE(SUM(CASE WHEN i.payment_method = 'CASH' THEN i.total_amount ELSE 0 END), 0)::bigint AS cash_revenue,
       COALESCE(SUM(CASE WHEN i.payment_method = 'TRANSFER' THEN i.total_amount ELSE 0 END), 0)::bigint AS transfer_revenue
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     ${whereSql}`,
    params
  );

  const breakdownRes = await db.query(
    `SELECT
       ${periodExpr} AS period,
       COUNT(*)::int AS invoice_count,
       COALESCE(SUM(i.room_charge), 0)::bigint AS room_revenue,
       COALESCE(SUM(i.service_charge), 0)::bigint AS service_revenue,
       COALESCE(SUM(i.total_amount), 0)::bigint AS total_revenue
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     ${whereSql}
     GROUP BY period
     ORDER BY period ASC`,
    params
  );

  const s = summaryRes.rows[0] || {};
  const paidInvoicesCount = Number(s.paid_invoices || 0);
  const totalRevenue = Number(s.total_revenue || 0);

  // Tong hop theo tung thang cho bieu do Frontend (admin-report.html)
  const monthlyRes = await db.query(
    `SELECT
       TO_CHAR(COALESCE(i.paid_at::date, b.check_out_date), 'YYYY-MM') AS month,
       COUNT(*)::int AS invoice_count,
       COALESCE(SUM(i.room_charge), 0)::bigint AS room_revenue,
       COALESCE(SUM(i.service_charge), 0)::bigint AS service_revenue,
       COALESCE(SUM(i.total_amount), 0)::bigint AS revenue
     FROM invoices i
     JOIN bookings b ON b.id = i.booking_id
     ${whereSql}
     GROUP BY month
     ORDER BY month ASC`,
    params
  );

  const monthMap = {};
  if (from && to) {
    const [fy, fm] = String(from).slice(0, 7).split('-').map(Number);
    const [ty, tm] = String(to).slice(0, 7).split('-').map(Number);
    let y = fy;
    let m = fm;
    while (y < ty || (y === ty && m <= tm)) {
      const key = `${y}-${String(m).padStart(2, '0')}`;
      monthMap[key] = {
        month: key,
        label: `Tháng ${String(m).padStart(2, '0')}/${y}`,
        invoice_count: 0,
        room_revenue: 0,
        service_revenue: 0,
        revenue: 0,
      };
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      if (Object.keys(monthMap).length > 36) break;
    }
  }

  monthlyRes.rows.forEach((r) => {
    const [y, m] = String(r.month).split('-');
    monthMap[r.month] = {
      month: r.month,
      label: `Tháng ${m}/${y}`,
      invoice_count: Number(r.invoice_count || 0),
      room_revenue: Number(r.room_revenue || 0),
      service_revenue: Number(r.service_revenue || 0),
      revenue: Number(r.revenue || 0),
    };
  });

  const byMonth = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));

  res.json({
    from: from || null,
    to: to || null,
    filters: {
      from: from || null,
      to: to || null,
      group_by,
    },
    summary: {
      paid_invoices: paidInvoicesCount,
      paid_invoice_count: paidInvoicesCount,
      average_revenue: paidInvoicesCount > 0 ? Math.round(totalRevenue / paidInvoicesCount) : 0,
      room_revenue: Number(s.room_revenue || 0),
      service_revenue: Number(s.service_revenue || 0),
      total_revenue: totalRevenue,
      cash_revenue: Number(s.cash_revenue || 0),
      transfer_revenue: Number(s.transfer_revenue || 0),
    },
    by_month: byMonth,
    breakdown: breakdownRes.rows.map((r) => ({
      period: r.period,
      invoice_count: Number(r.invoice_count || 0),
      room_revenue: Number(r.room_revenue || 0),
      service_revenue: Number(r.service_revenue || 0),
      total_revenue: Number(r.total_revenue || 0),
    })),
  });
}

async function getOccupancyReport(req, res) {
  const roomsRes = await db.query(
    `SELECT
       COUNT(*)::int AS total_rooms,
       COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available_rooms,
       COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied_rooms,
       COUNT(*) FILTER (WHERE status = 'CLEANING')::int AS cleaning_rooms,
       COUNT(*) FILTER (WHERE status = 'MAINTENANCE')::int AS maintenance_rooms
     FROM rooms`
  );

  const byTypeRes = await db.query(
    `SELECT
       rt.id AS room_type_id,
       rt.name AS room_type_name,
       rt.base_price,
       COUNT(r.id)::int AS total_rooms,
       COUNT(r.id) FILTER (WHERE r.status = 'AVAILABLE')::int AS available_rooms,
       COUNT(r.id) FILTER (WHERE r.status = 'OCCUPIED')::int AS occupied_rooms
     FROM room_types rt
     LEFT JOIN rooms r ON r.room_type_id = rt.id
     GROUP BY rt.id, rt.name, rt.base_price
     ORDER BY rt.id ASC`
  );

  const bookingsRes = await db.query(
    `SELECT
       COUNT(*)::int AS total_bookings,
       COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_bookings,
       COUNT(*) FILTER (WHERE status = 'CONFIRMED')::int AS confirmed_bookings,
       COUNT(*) FILTER (WHERE status = 'CHECKED_IN')::int AS checked_in_bookings,
       COUNT(*) FILTER (WHERE status = 'CHECKED_OUT')::int AS checked_out_bookings,
       COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled_bookings
     FROM bookings`
  );

  const r = roomsRes.rows[0] || {};
  const b = bookingsRes.rows[0] || {};
  const totalRooms = Number(r.total_rooms || 0);
  const occupiedRooms = Number(r.occupied_rooms || 0);
  const occupancyRate = totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(2)) : 0;

  res.json({
    rooms: {
      total_rooms: totalRooms,
      available_rooms: Number(r.available_rooms || 0),
      occupied_rooms: occupiedRooms,
      cleaning_rooms: Number(r.cleaning_rooms || 0),
      maintenance_rooms: Number(r.maintenance_rooms || 0),
      occupancy_rate_percent: occupancyRate,
    },
    by_room_type: byTypeRes.rows.map((item) => ({
      room_type_id: item.room_type_id,
      room_type_name: item.room_type_name,
      base_price: Number(item.base_price || 0),
      total_rooms: Number(item.total_rooms || 0),
      available_rooms: Number(item.available_rooms || 0),
      occupied_rooms: Number(item.occupied_rooms || 0),
    })),
    bookings: {
      total_bookings: Number(b.total_bookings || 0),
      pending_bookings: Number(b.pending_bookings || 0),
      confirmed_bookings: Number(b.confirmed_bookings || 0),
      checked_in_bookings: Number(b.checked_in_bookings || 0),
      checked_out_bookings: Number(b.checked_out_bookings || 0),
      cancelled_bookings: Number(b.cancelled_bookings || 0),
    },
  });
}

async function getServicesReport(req, res) {
  const { from, to } = req.query;
  validateDateRange(from, to);

  const params = [];
  const conditions = [];

  if (from) {
    params.push(from);
    conditions.push(`bs.created_at::date >= $${params.length}::date`);
  }
  if (to) {
    params.push(to);
    conditions.push(`bs.created_at::date <= $${params.length}::date`);
  }

  const { rows } = await db.query(
    `SELECT
       s.id AS service_id,
       s.name AS service_name,
       s.unit,
       s.price AS current_unit_price,
       COUNT(bs.id)::int AS usage_count,
       COALESCE(SUM(bs.quantity), 0)::int AS total_quantity,
       COALESCE(SUM(bs.total_price), 0)::bigint AS total_revenue
     FROM services s
     LEFT JOIN booking_services bs
       ON bs.service_id = s.id
       ${conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : ''}
     GROUP BY s.id, s.name, s.unit, s.price
     ORDER BY total_revenue DESC, s.id ASC`,
    params
  );

  const totalServiceRevenue = rows.reduce((acc, row) => acc + Number(row.total_revenue || 0), 0);
  const totalUsageCount = rows.reduce((acc, row) => acc + Number(row.usage_count || 0), 0);

  res.json({
    filters: {
      from: from || null,
      to: to || null,
    },
    summary: {
      total_usage_count: totalUsageCount,
      total_service_revenue: totalServiceRevenue,
    },
    data: rows.map((row) => ({
      service_id: row.service_id,
      service_name: row.service_name,
      unit: row.unit,
      current_unit_price: Number(row.current_unit_price || 0),
      usage_count: Number(row.usage_count || 0),
      total_quantity: Number(row.total_quantity || 0),
      total_revenue: Number(row.total_revenue || 0),
    })),
  });
}

module.exports = {
  getRevenueReport,
  getOccupancyReport,
  getServicesReport,
};
