import { Router } from 'express';
import type { Router as RouterType } from 'express';
import { db } from '../db';
import { authMiddleware, AuthRequest } from '../auth-utils';
import { z } from 'zod';

export const deliveryRouter: RouterType = Router();

interface GalleryRow {
  id: number;
  booking_id: number;
  name: string;
  password?: string;
  watermark_enabled: number;
  raw_download_enabled: number;
  share_url: string;
  created_at: string;
  updated_at: string;
}

interface PhotoRow {
  id: number;
  gallery_id: number;
  url: string;
  thumbnail_url: string;
  file_name: string;
  raw_url?: string;
  selected: number;
  retouch_status: string;
  retouch_notes?: string;
  created_at: string;
  updated_at: string;
}

function rowToGallery(row: GalleryRow) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    name: row.name,
    password: row.password,
    watermarkEnabled: !!row.watermark_enabled,
    rawDownloadEnabled: !!row.raw_download_enabled,
    shareUrl: row.share_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToPhoto(row: PhotoRow) {
  return {
    id: row.id,
    galleryId: row.gallery_id,
    url: row.url,
    thumbnailUrl: row.thumbnail_url,
    fileName: row.file_name,
    rawUrl: row.raw_url,
    selected: !!row.selected,
    retouchStatus: row.retouch_status,
    retouchNotes: row.retouch_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

deliveryRouter.get('/gallery/:bookingId', authMiddleware(), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.bookingId);
  if (isNaN(bookingId)) {
    res.status(400).json({ success: false, error: '无效的预约ID' });
    return;
  }
  const galleryRow = db.prepare('SELECT * FROM galleries WHERE booking_id = ?').get(bookingId) as GalleryRow;
  if (!galleryRow) {
    res.status(404).json({ success: false, error: '相册不存在' });
    return;
  }
  const photoRows = db
    .prepare('SELECT * FROM photos WHERE gallery_id = ? ORDER BY id ASC')
    .all(galleryRow.id) as PhotoRow[];
  const gallery = rowToGallery(galleryRow);
  const photos = photoRows.map(rowToPhoto);
  res.json({ success: true, data: { gallery, photos } });
});

deliveryRouter.get('/photos/:id', authMiddleware(), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: '无效的照片ID' });
    return;
  }
  const row = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as PhotoRow;
  if (!row) {
    res.status(404).json({ success: false, error: '照片不存在' });
    return;
  }
  res.json({ success: true, data: rowToPhoto(row) });
});

const selectSchema = z.object({
  selected: z.boolean(),
});

deliveryRouter.put('/photos/:id/select', authMiddleware(), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: '无效的照片ID' });
    return;
  }
  const parsed = selectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as PhotoRow;
  if (!photo) {
    res.status(404).json({ success: false, error: '照片不存在' });
    return;
  }
  const retouchStatus = parsed.data.selected ? 'selected' : 'pending';
  db.prepare("UPDATE photos SET selected = ?, retouch_status = ?, updated_at = datetime('now') WHERE id = ?")
    .run(parsed.data.selected ? 1 : 0, retouchStatus, id);
  const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as PhotoRow;
  res.json({ success: true, data: rowToPhoto(updated) });
});

const retouchSchema = z.object({
  retouchStatus: z.enum(['pending', 'selected', 'retouching', 'done']),
  retouchNotes: z.string().optional(),
});

deliveryRouter.put('/photos/:id/retouch', authMiddleware(), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: '无效的照片ID' });
    return;
  }
  const parsed = retouchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as PhotoRow;
  if (!photo) {
    res.status(404).json({ success: false, error: '照片不存在' });
    return;
  }
  db.prepare("UPDATE photos SET retouch_status = ?, retouch_notes = ?, updated_at = datetime('now') WHERE id = ?")
    .run(parsed.data.retouchStatus, parsed.data.retouchNotes ?? null, id);
  const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as PhotoRow;
  res.json({ success: true, data: rowToPhoto(updated) });
});

deliveryRouter.get('/progress/:bookingId', authMiddleware(), (req: AuthRequest, res) => {
  const bookingId = Number(req.params.bookingId);
  if (isNaN(bookingId)) {
    res.status(400).json({ success: false, error: '无效的预约ID' });
    return;
  }
  const gallery = db.prepare('SELECT id FROM galleries WHERE booking_id = ?').get(bookingId) as GalleryRow;
  if (!gallery) {
    res.status(404).json({ success: false, error: '相册不存在' });
    return;
  }
  const counts = db.prepare(`
    SELECT
      retouch_status,
      COUNT(*) as cnt
    FROM photos
    WHERE gallery_id = ? AND selected = 1
    GROUP BY retouch_status
  `).all(gallery.id) as any[];
  const progress = {
    bookingId,
    totalSelected: 0,
    completed: 0,
    inProgress: 0,
    pending: 0,
  };
  for (const row of counts) {
    progress.totalSelected += row.cnt;
    if (row.retouch_status === 'done') {
      progress.completed = row.cnt;
    } else if (row.retouch_status === 'retouching') {
      progress.inProgress = row.cnt;
    } else {
      progress.pending += row.cnt;
    }
  }
  res.json({ success: true, data: progress });
});

const permissionsSchema = z.object({
  watermarkEnabled: z.boolean(),
  rawDownloadEnabled: z.boolean(),
});

deliveryRouter.put('/gallery/:id/permissions', authMiddleware(), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: '无效的相册ID' });
    return;
  }
  const parsed = permissionsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '无效的请求参数' });
    return;
  }
  const gallery = db.prepare('SELECT * FROM galleries WHERE id = ?').get(id) as GalleryRow;
  if (!gallery) {
    res.status(404).json({ success: false, error: '相册不存在' });
    return;
  }
  db.prepare("UPDATE galleries SET watermark_enabled = ?, raw_download_enabled = ?, updated_at = datetime('now') WHERE id = ?")
    .run(parsed.data.watermarkEnabled ? 1 : 0, parsed.data.rawDownloadEnabled ? 1 : 0, id);
  const updated = db.prepare('SELECT * FROM galleries WHERE id = ?').get(id) as GalleryRow;
  res.json({ success: true, data: rowToGallery(updated) });
});
