import { Router } from 'express';
import type { Router as RouterType } from 'express';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';

export const orderRouter: RouterType = Router();

interface OrderRow {
  id: number;
  booking_id: number;
  customer_id: number;
  total_amount: number;
  deposit_amount: number;
  balance_amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

interface PaymentRow {
  id: number;
  order_id: number;
  type: string;
  amount: number;
  method: string;
  transaction_id?: string;
  success: number;
  created_at: string;
}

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
  contract_signed: number;
  contract_signed_at?: string;
  created_at: string;
  updated_at: string;
}

interface SlotRow {
  id: number;
  photographer_id: number;
  date: string;
  start_time: string;
  end_time: string;
  status: string;
  booking_id?: number;
}

function rowToOrder(row: OrderRow) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    customerId: row.customer_id,
    totalAmount: row.total_amount,
    depositAmount: row.deposit_amount,
    balanceAmount: row.balance_amount,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToPayment(row: PaymentRow) {
  return {
    id: row.id,
    orderId: row.order_id,
    type: row.type,
    amount: row.amount,
    method: row.method,
    transactionId: row.transaction_id,
    success: !!row.success,
    createdAt: row.created_at,
  };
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
    contractSigned: !!row.contract_signed,
    contractSignedAt: row.contract_signed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToSlot(row: SlotRow) {
  return {
    id: row.id,
    photographerId: row.photographer_id,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    status: row.status,
    bookingId: row.booking_id,
  };
}

orderRouter.get('/mine', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const rows = db
    .prepare(
      `SELECT o.*, b.slot_id, ts.date, ts.start_time, ts.end_time, p.name as package_name 
       FROM orders o 
       JOIN bookings b ON o.booking_id = b.id 
       JOIN time_slots ts ON b.slot_id = ts.id 
       JOIN packages p ON b.package_id = p.id 
       WHERE o.customer_id = ? 
       ORDER BY o.created_at DESC`
    )
    .all(userId) as any[];
  const orders = rows.map((row) => ({
    ...rowToOrder(row),
    slot: {
      id: row.slot_id,
      date: row.date,
      startTime: row.start_time,
      endTime: row.end_time,
    },
    packageName: row.package_name,
  }));
  res.json({ success: true, data: orders });
});

orderRouter.get('/:id', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const orderId = Number(req.params.id);
  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?')
    .get(orderId, userId) as OrderRow;
  if (!orderRow) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  const bookingRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(orderRow.booking_id) as BookingRow;
  const slotRow = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(bookingRow.slot_id) as SlotRow;
  const packageRow = db.prepare('SELECT name FROM packages WHERE id = ?').get(bookingRow.package_id) as any;
  const paymentRows = db
    .prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC')
    .all(orderId) as PaymentRow[];
  const order = rowToOrder(orderRow);
  const booking = rowToBooking(bookingRow);
  const slot = slotRow ? rowToSlot(slotRow) : null;
  const payments = paymentRows.map(rowToPayment);
  res.json({
    success: true,
    data: {
      ...order,
      booking,
      slot,
      packageName: packageRow?.name,
      payments,
    },
  });
});

orderRouter.post('/pay', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const { orderId, type, amount, cardNumber } = req.body;
  if (!orderId || !type || !amount || !cardNumber) {
    res.status(400).json({ success: false, error: '参数不完整' });
    return;
  }
  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?')
    .get(orderId, userId) as OrderRow;
  if (!orderRow) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  const order = rowToOrder(orderRow);
  let newStatus = order.status;
  if (type === 'deposit') {
    if (order.status !== 'awaiting_deposit') {
      res.status(400).json({ success: false, error: '当前订单状态无需支付定金' });
      return;
    }
    if (Math.abs(amount - order.depositAmount) > 0.01) {
      res.status(400).json({ success: false, error: '定金金额不正确' });
      return;
    }
    newStatus = 'deposit_paid';
  } else if (type === 'balance') {
    if (order.status !== 'awaiting_balance') {
      res.status(400).json({ success: false, error: '当前订单状态无需支付尾款' });
      return;
    }
    if (Math.abs(amount - order.balanceAmount) > 0.01) {
      res.status(400).json({ success: false, error: '尾款金额不正确' });
      return;
    }
    newStatus = 'paid';
  } else {
    res.status(400).json({ success: false, error: '支付类型无效' });
    return;
  }
  const transactionId = `SANDBOX_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const tx = db.transaction(() => {
    db
      .prepare('INSERT INTO payments (order_id, type, amount, method, transaction_id, success) VALUES (?, ?, ?, ?, ?, 1)')
      .run(orderId, type, amount, 'sandbox', transactionId);
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(newStatus, orderId);
    if (type === 'deposit') {
      db.prepare("UPDATE bookings SET status = 'confirmed', updated_at = datetime('now') WHERE id = ?").run(
        order.bookingId
      );
    }
  });
  tx();
  const payment = db.prepare('SELECT * FROM payments WHERE transaction_id = ?').get(transactionId) as PaymentRow;
  const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as OrderRow;
  res.json({
    success: true,
    data: {
      order: rowToOrder(updatedOrder),
      payment: rowToPayment(payment),
    },
  });
});

orderRouter.post('/reschedule', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const { orderId, newSlotId, reason } = req.body;
  if (!orderId || !newSlotId) {
    res.status(400).json({ success: false, error: '参数不完整' });
    return;
  }
  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?')
    .get(orderId, userId) as OrderRow;
  if (!orderRow) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  if (!['deposit_paid', 'awaiting_balance', 'paid'].includes(orderRow.status)) {
    res.status(400).json({ success: false, error: '当前订单状态不支持改期' });
    return;
  }
  const bookingRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(orderRow.booking_id) as BookingRow;
  const oldSlotId = bookingRow.slot_id;
  if (oldSlotId === newSlotId) {
    res.status(400).json({ success: false, error: '新旧档期相同' });
    return;
  }
  const newSlotRow = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(newSlotId) as SlotRow;
  if (!newSlotRow) {
    res.status(404).json({ success: false, error: '新档期不存在' });
    return;
  }
  if (newSlotRow.status !== 'available') {
    res.status(400).json({ success: false, error: '新档期不可用' });
    return;
  }
  if (newSlotRow.photographer_id !== bookingRow.photographer_id) {
    res.status(400).json({ success: false, error: '新档期不属于该摄影师' });
    return;
  }
  const oldSlotRow = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(oldSlotId) as SlotRow;
  const oldDate = new Date(oldSlotRow.date + 'T' + oldSlotRow.start_time);
  const now = new Date();
  const diffDays = Math.ceil((oldDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  let rescheduleFee = 0;
  if (diffDays < 7) {
    rescheduleFee = orderRow.total_amount * 0.1;
  } else if (diffDays < 14) {
    rescheduleFee = orderRow.total_amount * 0.05;
  }
  const tx = db.transaction(() => {
    db.prepare("UPDATE time_slots SET status = 'available', booking_id = NULL, updated_at = datetime('now') WHERE id = ?").run(
      oldSlotId
    );
    db.prepare("UPDATE time_slots SET status = 'booked', booking_id = ?, updated_at = datetime('now') WHERE id = ?").run(
      bookingRow.id,
      newSlotId
    );
    db.prepare("UPDATE bookings SET slot_id = ?, updated_at = datetime('now') WHERE id = ?").run(newSlotId, bookingRow.id);
    if (rescheduleFee > 0) {
      const newTotal = orderRow.total_amount + rescheduleFee;
      const newBalance = orderRow.balance_amount + rescheduleFee;
      db.prepare("UPDATE orders SET total_amount = ?, balance_amount = ?, updated_at = datetime('now') WHERE id = ?").run(
        newTotal,
        newBalance,
        orderId
      );
      db
        .prepare('INSERT INTO payments (order_id, type, amount, method, transaction_id, success) VALUES (?, ?, ?, ?, ?, 1)')
        .run(orderId, 'balance', rescheduleFee, 'sandbox', `RESCHEDULE_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
    }
  });
  tx();
  const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as OrderRow;
  const updatedBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingRow.id) as BookingRow;
  const updatedSlot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(newSlotId) as SlotRow;
  res.json({
    success: true,
    data: {
      order: rowToOrder(updatedOrder),
      booking: rowToBooking(updatedBooking),
      slot: rowToSlot(updatedSlot),
      rescheduleFee,
      reason,
    },
  });
});

orderRouter.post('/refund', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const { orderId, reason } = req.body;
  if (!orderId) {
    res.status(400).json({ success: false, error: '参数不完整' });
    return;
  }
  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ?')
    .get(orderId, userId) as OrderRow;
  if (!orderRow) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  if (!['deposit_paid', 'awaiting_balance', 'paid'].includes(orderRow.status)) {
    res.status(400).json({ success: false, error: '当前订单状态不支持退款' });
    return;
  }
  const bookingRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(orderRow.booking_id) as BookingRow;
  const slotRow = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(bookingRow.slot_id) as SlotRow;
  const shootDate = new Date(slotRow.date + 'T' + slotRow.start_time);
  const now = new Date();
  const diffDays = Math.ceil((shootDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  let refundRate = 0;
  if (diffDays >= 30) {
    refundRate = 1;
  } else if (diffDays >= 14) {
    refundRate = 0.8;
  } else if (diffDays >= 7) {
    refundRate = 0.5;
  } else if (diffDays >= 3) {
    refundRate = 0.3;
  } else {
    refundRate = 0;
  }
  const paidPayments = db
    .prepare('SELECT * FROM payments WHERE order_id = ? AND success = 1')
    .all(orderId) as PaymentRow[];
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const refundAmount = Math.round(totalPaid * refundRate * 100) / 100;
  const tx = db.transaction(() => {
    db.prepare("UPDATE time_slots SET status = 'available', booking_id = NULL, updated_at = datetime('now') WHERE id = ?").run(
      bookingRow.slot_id
    );
    db.prepare("UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(bookingRow.id);
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      refundAmount > 0 ? 'refunded' : 'cancelled',
      orderId
    );
  });
  tx();
  const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as OrderRow;
  res.json({
    success: true,
    data: {
      order: rowToOrder(updatedOrder),
      refundAmount,
      refundRate,
      daysBeforeShoot: diffDays,
      totalPaid,
      reason,
    },
  });
});
