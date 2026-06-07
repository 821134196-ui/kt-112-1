import { Router } from 'express';
import type { Router as RouterType } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';

export const packageRouter: RouterType = Router();

interface PackageRow {
  id: number;
  name: string;
  category: string;
  description: string;
  base_price: number;
  duration_hours: number;
  included_photos: number;
  cover_image: string;
  sample_images: string;
  deposit_rate: number;
  active: number;
  created_at: string;
  updated_at: string;
}

interface AddonRow {
  id: number;
  package_id: number;
  name: string;
  description: string;
  price: number;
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
  created_at: string;
  updated_at: string;
}

function rowToPackage(row: PackageRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    basePrice: row.base_price,
    durationHours: row.duration_hours,
    includedPhotos: row.included_photos,
    coverImage: row.cover_image,
    sampleImages: JSON.parse(row.sample_images || '[]'),
    depositRate: row.deposit_rate,
    active: !!row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToAddon(row: AddonRow) {
  return {
    id: row.id,
    packageId: row.package_id,
    name: row.name,
    description: row.description,
    price: row.price,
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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

packageRouter.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM packages WHERE active = 1 ORDER BY created_at DESC')
    .all() as PackageRow[];
  const packages = rows.map(rowToPackage);
  res.json({ success: true, data: packages });
});

packageRouter.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: '无效的套餐ID' });
    return;
  }
  const packageRow = db.prepare('SELECT * FROM packages WHERE id = ?').get(id) as PackageRow;
  if (!packageRow) {
    res.status(404).json({ success: false, error: '套餐不存在' });
    return;
  }
  const addonRows = db
    .prepare('SELECT * FROM addons WHERE package_id = ? ORDER BY id ASC')
    .all(id) as AddonRow[];
  const pkg = rowToPackage(packageRow);
  const addons = addonRows.map(rowToAddon);
  res.json({ success: true, data: { ...pkg, addons } });
});

const createPackageSchema = z.object({
  name: z.string().min(1),
  category: z.enum(['portrait', 'wedding', 'commercial', 'family', 'event']),
  description: z.string().default(''),
  basePrice: z.number().positive(),
  durationHours: z.number().int().positive().default(2),
  includedPhotos: z.number().int().positive().default(20),
  coverImage: z.string().default(''),
  sampleImages: z.array(z.string()).default([]),
  depositRate: z.number().min(0).max(1).default(0.3),
});

packageRouter.post('/', authMiddleware(['admin']), (req: AuthRequest, res) => {
  const parsed = createPackageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const data = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO packages (name, category, description, base_price, duration_hours, included_photos, cover_image, sample_images, deposit_rate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.name,
      data.category,
      data.description,
      data.basePrice,
      data.durationHours,
      data.includedPhotos,
      data.coverImage,
      JSON.stringify(data.sampleImages),
      data.depositRate
    );
  const packageRow = db.prepare('SELECT * FROM packages WHERE id = ?').get(result.lastInsertRowid) as PackageRow;
  res.json({ success: true, data: rowToPackage(packageRow) });
});

const createAddonSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(''),
  price: z.number().nonnegative(),
});

packageRouter.post('/:id/addons', authMiddleware(['admin']), (req: AuthRequest, res) => {
  const packageId = Number(req.params.id);
  if (isNaN(packageId)) {
    res.status(400).json({ success: false, error: '无效的套餐ID' });
    return;
  }
  const packageRow = db.prepare('SELECT id FROM packages WHERE id = ?').get(packageId);
  if (!packageRow) {
    res.status(404).json({ success: false, error: '套餐不存在' });
    return;
  }
  const parsed = createAddonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const data = parsed.data;
  const result = db
    .prepare('INSERT INTO addons (package_id, name, description, price) VALUES (?, ?, ?, ?)')
    .run(packageId, data.name, data.description, data.price);
  const addonRow = db.prepare('SELECT * FROM addons WHERE id = ?').get(result.lastInsertRowid) as AddonRow;
  res.json({ success: true, data: rowToAddon(addonRow) });
});

packageRouter.get('/calendar', (req, res) => {
  const { photographerId, startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    res.status(400).json({ success: false, error: '缺少开始日期或结束日期' });
    return;
  }
  let query = 'SELECT * FROM time_slots WHERE date >= ? AND date <= ?';
  const params: any[] = [startDate, endDate];
  if (photographerId) {
    const pid = Number(photographerId);
    if (isNaN(pid)) {
      res.status(400).json({ success: false, error: '无效的摄影师ID' });
      return;
    }
    query += ' AND photographer_id = ?';
    params.push(pid);
  }
  query += ' ORDER BY date ASC, start_time ASC';
  const rows = db.prepare(query).all(...params) as SlotRow[];
  const slots = rows.map(rowToSlot);
  res.json({ success: true, data: slots });
});

const createSlotSchema = z.object({
  photographerId: z.number().int().positive(),
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  status: z.enum(['available', 'booked', 'blocked']).default('available'),
});

packageRouter.post('/slots', authMiddleware(['admin']), (req: AuthRequest, res) => {
  const parsed = createSlotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const data = parsed.data;
  const photographerRow = db.prepare('SELECT id FROM photographers WHERE id = ?').get(data.photographerId);
  if (!photographerRow) {
    res.status(404).json({ success: false, error: '摄影师不存在' });
    return;
  }
  const result = db
    .prepare('INSERT INTO time_slots (photographer_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?)')
    .run(data.photographerId, data.date, data.startTime, data.endTime, data.status);
  const slotRow = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(result.lastInsertRowid) as SlotRow;
  res.json({ success: true, data: rowToSlot(slotRow) });
});
