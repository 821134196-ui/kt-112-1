import express from 'express';
import type { Router as RouterType } from 'express';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';

export const portalRouter: RouterType = express.Router();

function buildProgressSteps(status: string, createdAt: string) {
  const allSteps = [
    { key: 'booked', label: '下单成功', minStatus: 'pending' },
    { key: 'confirmed', label: '商家已确认', minStatus: 'confirmed' },
    { key: 'in_progress', label: '拍摄进行中', minStatus: 'in_progress' },
    { key: 'completed', label: '已完成', minStatus: 'completed' },
  ];
  const statusOrder = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  const currentIndex = statusOrder.indexOf(status);
  return allSteps.map((step, idx) => {
    const stepStatusIndex = statusOrder.indexOf(step.minStatus);
    let stepStatus: string;
    if (status === 'cancelled') {
      stepStatus = idx === 0 ? 'done' : 'pending';
    } else if (stepStatusIndex < currentIndex) {
      stepStatus = 'done';
    } else if (stepStatusIndex === currentIndex) {
      stepStatus = 'current';
    } else {
      stepStatus = 'pending';
    }
    const result: Record<string, any> = {
      key: step.key,
      label: step.label,
      status: stepStatus,
    };
    if (stepStatus === 'done' || stepStatus === 'current') {
      if (step.key === 'booked') {
        result.date = createdAt;
      }
    }
    return result;
  });
}

portalRouter.get('/progress/:bookingId', authMiddleware(['customer', 'photographer', 'admin']), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.bookingId);
  if (!bookingId) {
    res.status(400).json({ success: false, error: '无效的订单ID' });
    return;
  }
  const booking = db.prepare('SELECT id, status, created_at, customer_id, photographer_id FROM bookings WHERE id = ?').get(bookingId) as any;
  if (!booking) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  if (req.user!.role !== 'admin' && req.user!.userId !== booking.customer_id && req.user!.userId !== booking.photographer_id) {
    res.status(403).json({ success: false, error: '无权查看此订单' });
    return;
  }
  const steps = buildProgressSteps(booking.status, booking.created_at);
  const currentStep = steps.findIndex((s) => s.status === 'current');
  const result = {
    bookingId: booking.id,
    steps,
    currentStep: currentStep >= 0 ? currentStep : steps.length - 1,
  };
  res.json({ success: true, data: result });
});

portalRouter.post('/reviews', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const { bookingId, rating, content, images } = req.body;
  if (!bookingId || !rating || !content) {
    res.status(400).json({ success: false, error: '缺少必要参数' });
    return;
  }
  if (rating < 1 || rating > 5) {
    res.status(400).json({ success: false, error: '评分必须在1-5之间' });
    return;
  }
  const booking = db.prepare('SELECT id, status, customer_id FROM bookings WHERE id = ?').get(bookingId) as any;
  if (!booking) {
    res.status(404).json({ success: false, error: '订单不存在' });
    return;
  }
  if (booking.customer_id !== req.user!.userId) {
    res.status(403).json({ success: false, error: '无权评价此订单' });
    return;
  }
  if (booking.status !== 'completed') {
    res.status(400).json({ success: false, error: '只能评价已完成的订单' });
    return;
  }
  const existing = db.prepare('SELECT id FROM reviews WHERE booking_id = ?').get(bookingId);
  if (existing) {
    res.status(400).json({ success: false, error: '该订单已评价' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO reviews (booking_id, customer_id, rating, content, images)
    VALUES (?, ?, ?, ?, ?)
  `).run(bookingId, req.user!.userId, rating, content, JSON.stringify(images || []));
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid) as any;
  const data = {
    id: review.id,
    bookingId: review.booking_id,
    customerId: review.customer_id,
    rating: review.rating,
    content: review.content,
    images: JSON.parse(review.images || '[]'),
    replied: review.replied || undefined,
    createdAt: review.created_at,
    updatedAt: review.updated_at,
  };
  res.json({ success: true, data });
});

portalRouter.get('/reviews/:bookingId', authMiddleware(['customer', 'photographer', 'admin']), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.bookingId);
  if (!bookingId) {
    res.status(400).json({ success: false, error: '无效的订单ID' });
    return;
  }
  const review = db.prepare('SELECT * FROM reviews WHERE booking_id = ?').get(bookingId) as any;
  if (!review) {
    res.json({ success: true, data: null });
    return;
  }
  const booking = db.prepare('SELECT customer_id, photographer_id FROM bookings WHERE id = ?').get(bookingId) as any;
  if (req.user!.role !== 'admin' && req.user!.userId !== booking.customer_id && req.user!.userId !== booking.photographer_id) {
    res.status(403).json({ success: false, error: '无权查看此评价' });
    return;
  }
  const data = {
    id: review.id,
    bookingId: review.booking_id,
    customerId: review.customer_id,
    rating: review.rating,
    content: review.content,
    images: JSON.parse(review.images || '[]'),
    replied: review.replied || undefined,
    createdAt: review.created_at,
    updatedAt: review.updated_at,
  };
  res.json({ success: true, data });
});

portalRouter.get('/coupons/mine', authMiddleware(['customer']), (req: AuthRequest, res) => {
  const rows = db.prepare('SELECT * FROM coupons WHERE customer_id = ? ORDER BY created_at DESC').all(req.user!.userId) as any[];
  const data = rows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minPurchase: row.min_purchase,
    validFrom: row.valid_from,
    validUntil: row.valid_until,
    used: !!row.used,
    createdAt: row.created_at,
    updatedAt: row.created_at,
  }));
  res.json({ success: true, data });
});

function generateCouponCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

portalRouter.post('/coupons/generate', authMiddleware(['customer', 'admin']), (req: AuthRequest, res) => {
  const { bookingId, customerId } = req.body;
  let targetCustomerId: number;
  if (req.user!.role === 'admin') {
    const bookingRow = bookingId ? (db.prepare('SELECT customer_id FROM bookings WHERE id = ?').get(bookingId) as { customer_id: number } | undefined) : undefined;
    targetCustomerId = customerId || (bookingRow?.customer_id ?? 0) as number;
    if (!targetCustomerId) {
      res.status(400).json({ success: false, error: '缺少客户ID或有效订单ID' });
      return;
    }
  } else {
    if (!bookingId) {
      res.status(400).json({ success: false, error: '缺少订单ID' });
      return;
    }
    const booking = db.prepare('SELECT customer_id, status FROM bookings WHERE id = ?').get(bookingId) as any;
    if (!booking) {
      res.status(404).json({ success: false, error: '订单不存在' });
      return;
    }
    if (booking.customer_id !== req.user!.userId) {
      res.status(403).json({ success: false, error: '无权操作此订单' });
      return;
    }
    if (booking.status !== 'completed') {
      res.status(400).json({ success: false, error: '只能为已完成的订单生成复购券' });
      return;
    }
    targetCustomerId = booking.customer_id;
  }
  let code: string;
  let attempts = 0;
  do {
    code = generateCouponCode();
    const existing = db.prepare('SELECT id FROM coupons WHERE code = ?').get(code);
    if (!existing) break;
    attempts++;
  } while (attempts < 10);
  if (attempts >= 10) {
    res.status(500).json({ success: false, error: '生成优惠券代码失败' });
    return;
  }
  const now = new Date();
  const validFrom = now.toISOString();
  const validUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const result = db.prepare(`
    INSERT INTO coupons (customer_id, code, discount_type, discount_value, min_purchase, valid_from, valid_until)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(targetCustomerId, code, 'percentage', 10, 0, validFrom, validUntil);
  const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.lastInsertRowid) as any;
  const data = {
    id: row.id,
    customerId: row.customer_id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minPurchase: row.min_purchase,
    validFrom: row.valid_from,
    validUntil: row.valid_until,
    used: !!row.used,
    createdAt: row.created_at,
    updatedAt: row.created_at,
  };
  res.json({ success: true, data });
});
