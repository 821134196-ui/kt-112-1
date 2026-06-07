import { Router } from 'express';
import type { Router as RouterType } from 'express';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';

export const bookingRouter: RouterType = Router();

interface BookingRow {
  id: number;
  customer_id: number;
  photographer_id: number;
  package_id: number;
  slot_id: number;
  addon_ids: string;
  status: string;
  total_amount: number;
  notes?: string;
  questionnaire: string;
  contract_signed: number;
  contract_signed_at?: string;
  created_at: string;
  updated_at: string;
}

function rowToBooking(row: BookingRow) {
  return {
    id: row.id,
    customerId: row.customer_id,
    photographerId: row.photographer_id,
    packageId: row.package_id,
    slotId: row.slot_id,
    addonIds: JSON.parse(row.addon_ids || '[]'),
    status: row.status,
    totalAmount: row.total_amount,
    notes: row.notes,
    questionnaire: row.questionnaire ? JSON.parse(row.questionnaire) : {},
    contractSigned: row.contract_signed === 1,
    contractSignedAt: row.contract_signed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

bookingRouter.post('/', authMiddleware(['customer']), async (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const { photographerId, packageId, slotId, addonIds = [], questionnaire, notes } = req.body;
  if (!photographerId || !packageId || !slotId) {
    res.status(400).json({ success: false, error: '缺少必要参数' });
    return;
  }
  const pkg = db.prepare('SELECT * FROM packages WHERE id = ? AND active = 1').get(packageId) as any;
  if (!pkg) {
    res.status(404).json({ success: false, error: '套餐不存在' });
    return;
  }
  const photographer = db
    .prepare('SELECT * FROM photographers WHERE id = ? AND active = 1')
    .get(photographerId) as any;
  if (!photographer) {
    res.status(404).json({ success: false, error: '摄影师不存在' });
    return;
  }
  const slot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(slotId) as any;
  if (!slot) {
    res.status(404).json({ success: false, error: '时间段不存在' });
    return;
  }
  if (slot.status !== 'available') {
    res.status(400).json({ success: false, error: '该时间段已被预约或锁定' });
    return;
  }
  if (slot.photographer_id !== photographerId) {
    res.status(400).json({ success: false, error: '时间段与摄影师不匹配' });
    return;
  }
  let totalAmount = pkg.base_price;
  const validAddonIds: number[] = [];
  for (const addonId of addonIds) {
    const addon = db
      .prepare('SELECT * FROM addons WHERE id = ? AND package_id = ?')
      .get(addonId, packageId) as any;
    if (addon) {
      totalAmount += addon.price;
      validAddonIds.push(addonId);
    }
  }
  const depositAmount = totalAmount * pkg.deposit_rate;
  const balanceAmount = totalAmount - depositAmount;
  const trx = db.transaction(() => {
    db.prepare('UPDATE time_slots SET status = ? WHERE id = ?').run('booked', slotId);
    const bookingResult = db
      .prepare(
        `
      INSERT INTO bookings (customer_id, photographer_id, package_id, slot_id, addon_ids, total_amount, notes, questionnaire)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `
      )
      .run(
        userId,
        photographerId,
        packageId,
        slotId,
        JSON.stringify(validAddonIds),
        totalAmount,
        notes || null,
        questionnaire ? JSON.stringify(questionnaire) : '{}'
      );
    const bookingId = bookingResult.lastInsertRowid as number;
    db.prepare('UPDATE time_slots SET booking_id = ? WHERE id = ?').run(bookingId, slotId);
    db
      .prepare(
        `
      INSERT INTO orders (booking_id, customer_id, total_amount, deposit_amount, balance_amount, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `
      )
      .run(bookingId, userId, totalAmount, depositAmount, balanceAmount, 'awaiting_deposit');
    return bookingId;
  });
  try {
    const bookingId = trx();
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
    res.json({ success: true, data: rowToBooking(booking) });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || '创建预约失败' });
  }
});

bookingRouter.get('/mine', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const rows = db
    .prepare('SELECT * FROM bookings WHERE customer_id = ? ORDER BY created_at DESC')
    .all(userId) as BookingRow[];
  res.json({ success: true, data: rows.map(rowToBooking) });
});

bookingRouter.get('/', authMiddleware(['photographer', 'admin']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const role = req.user!.role;
  let rows: BookingRow[];
  if (role === 'admin') {
    rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all() as BookingRow[];
  } else {
    const photographer = db.prepare('SELECT id FROM photographers WHERE user_id = ?').get(userId) as any;
    if (!photographer) {
      res.status(404).json({ success: false, error: '摄影师档案不存在' });
      return;
    }
    rows = db
      .prepare('SELECT * FROM bookings WHERE photographer_id = ? ORDER BY created_at DESC')
      .all(photographer.id) as BookingRow[];
  }
  res.json({ success: true, data: rows.map(rowToBooking) });
});

bookingRouter.get('/:id', authMiddleware(), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.id);
  const userId = req.user!.userId;
  const role = req.user!.role;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  if (!booking) {
    res.status(404).json({ success: false, error: '预约不存在' });
    return;
  }
  if (role === 'customer' && booking.customer_id !== userId) {
    res.status(403).json({ success: false, error: '无权查看此预约' });
    return;
  }
  if (role === 'photographer') {
    const photographer = db.prepare('SELECT id FROM photographers WHERE user_id = ?').get(userId) as any;
    if (!photographer || photographer.id !== booking.photographer_id) {
      res.status(403).json({ success: false, error: '无权查看此预约' });
      return;
    }
  }
  res.json({ success: true, data: rowToBooking(booking) });
});

bookingRouter.put('/:id/questionnaire', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.id);
  const userId = req.user!.userId;
  const { questionnaire } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  if (!booking) {
    res.status(404).json({ success: false, error: '预约不存在' });
    return;
  }
  if (booking.customer_id !== userId) {
    res.status(403).json({ success: false, error: '无权修改此预约' });
    return;
  }
  db.prepare("UPDATE bookings SET questionnaire = ?, updated_at = datetime('now') WHERE id = ?").run(
    JSON.stringify(questionnaire || {}),
    bookingId
  );
  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  res.json({ success: true, data: rowToBooking(updated) });
});

bookingRouter.post('/:id/contract', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.id);
  const userId = req.user!.userId;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  if (!booking) {
    res.status(404).json({ success: false, error: '预约不存在' });
    return;
  }
  if (booking.customer_id !== userId) {
    res.status(403).json({ success: false, error: '无权签署此合同' });
    return;
  }
  if (booking.contract_signed === 1) {
    res.status(400).json({ success: false, error: '合同已签署' });
    return;
  }
  db.prepare(
    "UPDATE bookings SET contract_signed = 1, contract_signed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?"
  ).run(bookingId);
  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  res.json({ success: true, data: rowToBooking(updated) });
});

bookingRouter.put('/:id/status', authMiddleware(['photographer', 'admin']), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.id);
  const userId = req.user!.userId;
  const role = req.user!.role;
  const { status } = req.body;
  const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ success: false, error: '无效的状态值' });
    return;
  }
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  if (!booking) {
    res.status(404).json({ success: false, error: '预约不存在' });
    return;
  }
  if (role === 'photographer') {
    const photographer = db.prepare('SELECT id FROM photographers WHERE user_id = ?').get(userId) as any;
    if (!photographer || photographer.id !== booking.photographer_id) {
      res.status(403).json({ success: false, error: '无权修改此预约' });
      return;
    }
  }
  db.prepare("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, bookingId);
  if (status === 'cancelled') {
    db.prepare("UPDATE time_slots SET status = 'available', booking_id = NULL WHERE id = ?").run(booking.slot_id);
  }
  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
  res.json({ success: true, data: rowToBooking(updated) });
});
