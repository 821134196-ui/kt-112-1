import express from 'express';
import type { Router as RouterType } from 'express';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';

export const adminRouter: RouterType = express.Router();

adminRouter.use(authMiddleware(['admin']));

adminRouter.get('/schedule', (req: AuthRequest, res) => {
  const { date, photographerId } = req.query;
  const conditions: string[] = [];
  const params: any[] = [];
  if (date) {
    conditions.push('ts.date = ?');
    params.push(date);
  }
  if (photographerId) {
    conditions.push('b.photographer_id = ?');
    params.push(Number(photographerId));
  }
  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const rows = db.prepare(`
    SELECT b.id, ts.date, ts.start_time AS time,
           uc.name AS customerName,
           p.name AS packageName,
           up.name AS photographerName,
           b.status
    FROM bookings b
    JOIN time_slots ts ON b.slot_id = ts.id
    JOIN users uc ON b.customer_id = uc.id
    JOIN packages p ON b.package_id = p.id
    JOIN photographers ph ON b.photographer_id = ph.id
    JOIN users up ON ph.user_id = up.id
    ${where}
    ORDER BY ts.date, ts.start_time
  `).all(...params) as any[];
  const schedule = rows.map((r) => ({
    id: r.id,
    date: r.date,
    time: r.time,
    customerName: r.customerName,
    packageName: r.packageName,
    photographerName: r.photographerName,
    status: r.status,
  }));
  res.json({ success: true, data: schedule });
});

adminRouter.get('/photos', (req: AuthRequest, res) => {
  const { bookingId, customerId, approved } = req.query;
  const conditions: string[] = [];
  const params: any[] = [];
  if (bookingId) {
    conditions.push('b.id = ?');
    params.push(Number(bookingId));
  }
  if (customerId) {
    conditions.push('b.customer_id = ?');
    params.push(Number(customerId));
  }
  if (approved !== undefined) {
    if (approved === 'true') {
      conditions.push("ph.retouch_status = 'done'");
    } else {
      conditions.push("ph.retouch_status != 'done'");
    }
  }
  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const rows = db.prepare(`
    SELECT ph.id, b.customer_id AS customerId, b.id AS bookingId,
           ph.url, ph.retouch_status, ph.selected
    FROM photos ph
    JOIN galleries g ON ph.gallery_id = g.id
    JOIN bookings b ON g.booking_id = b.id
    ${where}
    ORDER BY ph.created_at DESC
  `).all(...params) as any[];
  const photos = rows.map((r) => ({
    id: r.id,
    customerId: r.customerId,
    bookingId: r.bookingId,
    url: r.url,
    approved: r.retouch_status === 'done',
    tags: [],
  }));
  res.json({ success: true, data: photos });
});

adminRouter.put('/photos/:id/approve', (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
  if (!photo) {
    res.status(404).json({ success: false, error: '照片不存在' });
    return;
  }
  db.prepare("UPDATE photos SET retouch_status = 'done', updated_at = datetime('now') WHERE id = ?").run(id);
  res.json({ success: true, data: { id, approved: true } });
});

adminRouter.get('/reports/sales', (req: AuthRequest, res) => {
  const period = (req.query.period as string) || 'month';
  const now = new Date();
  let startDate: Date;
  if (period === 'week') {
    startDate = new Date(now);
    startDate.setDate(now.getDate() - 7);
  } else {
    startDate = new Date(now);
    startDate.setMonth(now.getMonth() - 1);
  }
  const startStr = startDate.toISOString().slice(0, 19).replace('T', ' ');
  const orders = db.prepare(`
    SELECT o.*, b.photographer_id, b.package_id
    FROM orders o
    JOIN bookings b ON o.booking_id = b.id
    WHERE o.created_at >= ? AND o.status != 'cancelled'
  `).all(startStr) as any[];
  const totalRevenue = orders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalBookings = orders.length;
  const averageOrderValue = totalBookings > 0 ? totalRevenue / totalBookings : 0;
  const byPackageMap = new Map<number, { name: string; count: number; revenue: number }>();
  const byPhotographerMap = new Map<number, { name: string; count: number; revenue: number }>();
  for (const order of orders) {
    const pkg = db.prepare('SELECT name FROM packages WHERE id = ?').get(order.package_id) as any;
    const photog = db.prepare(`
      SELECT u.name FROM photographers p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(order.photographer_id) as any;
    if (pkg) {
      const existing = byPackageMap.get(order.package_id) || { name: pkg.name, count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += order.total_amount;
      byPackageMap.set(order.package_id, existing);
    }
    if (photog) {
      const existing = byPhotographerMap.get(order.photographer_id) || { name: photog.name, count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += order.total_amount;
      byPhotographerMap.set(order.photographer_id, existing);
    }
  }
  const report = {
    period,
    totalRevenue,
    totalBookings,
    averageOrderValue,
    byPackage: Array.from(byPackageMap.values()),
    byPhotographer: Array.from(byPhotographerMap.values()),
  };
  res.json({ success: true, data: report });
});

adminRouter.get('/stats', (req: AuthRequest, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('customer') as any;
  const totalPhotographers = db.prepare('SELECT COUNT(*) as count FROM photographers WHERE active = 1').get() as any;
  const totalBookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get() as any;
  const completedBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'completed'").get() as any;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total_amount), 0) as sum FROM orders WHERE status != 'cancelled'").get() as any;
  const pendingReviews = db.prepare("SELECT COUNT(*) as count FROM reviews WHERE replied IS NULL").get() as any;
  const totalPhotos = db.prepare('SELECT COUNT(*) as count FROM photos').get() as any;
  const pendingPhotos = db.prepare("SELECT COUNT(*) as count FROM photos WHERE retouch_status != 'done'").get() as any;
  res.json({
    success: true,
    data: {
      totalUsers: totalUsers.count,
      totalPhotographers: totalPhotographers.count,
      totalBookings: totalBookings.count,
      completedBookings: completedBookings.count,
      totalRevenue: totalRevenue.sum,
      pendingReviews: pendingReviews.count,
      totalPhotos: totalPhotos.count,
      pendingPhotos: pendingPhotos.count,
    },
  });
});
