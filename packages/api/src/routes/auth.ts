import { Router } from 'express';
import type { Router as RouterType } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db';
import { signToken, authMiddleware, AuthRequest } from '../auth-utils';

export const authRouter: RouterType = Router();

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().min(1),
  password: z.string().min(6),
  role: z.enum(['customer', 'photographer', 'admin']),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '请求参数无效' });
    return;
  }
  const { email, name, phone, password, role } = parsed.data;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(400).json({ success: false, error: '该邮箱已被注册' });
    return;
  }
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (email, name, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(email, name, phone, passwordHash, role);
  const userId = result.lastInsertRowid as number;
  if (role === 'photographer') {
    db
      .prepare(
        'INSERT INTO photographers (user_id, specialty, bio, portfolio_urls, rating, active) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(userId, '未设置', '', '[]', 5, 1);
  }
  const payload = { userId, role, email } as const;
  const token = signToken(payload);
  const user = db
    .prepare(
      'SELECT id, email, name, phone, role, avatar_url, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(userId) as any;
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatar_url,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    },
  });
});

authRouter.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: '请求参数无效' });
    return;
  }
  const { email, password } = parsed.data;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user) {
    res.status(401).json({ success: false, error: '邮箱或密码错误' });
    return;
  }
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ success: false, error: '邮箱或密码错误' });
    return;
  }
  const payload = { userId: user.id, role: user.role, email: user.email } as const;
  const token = signToken(payload);
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatar_url,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    },
  });
});

authRouter.get('/me', authMiddleware(), (req: AuthRequest, res) => {
  const user = db
    .prepare(
      'SELECT id, email, name, phone, role, avatar_url, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(req.user!.userId) as any;
  if (!user) {
    res.status(404).json({ success: false, error: '用户不存在' });
    return;
  }
  const userData: Record<string, any> = {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    avatarUrl: user.avatar_url,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
  if (user.role === 'photographer') {
    const photographer = db.prepare('SELECT * FROM photographers WHERE user_id = ?').get(user.id) as any;
    if (photographer) {
      userData.photographer = {
        id: photographer.id,
        userId: photographer.user_id,
        specialty: photographer.specialty,
        bio: photographer.bio,
        portfolioUrls: JSON.parse(photographer.portfolio_urls),
        rating: photographer.rating,
        active: photographer.active === 1,
      };
    }
  }
  res.json({ success: true, data: userData });
});

authRouter.get('/photographers', (req, res) => {
  const rows = db
    .prepare(
      `
    SELECT 
      p.id as p_id,
      p.user_id as p_user_id,
      p.specialty as p_specialty,
      p.bio as p_bio,
      p.portfolio_urls as p_portfolio_urls,
      p.rating as p_rating,
      p.active as p_active,
      p.created_at as p_created_at,
      p.updated_at as p_updated_at,
      u.id as u_id,
      u.name as u_name,
      u.email as u_email,
      u.avatar_url as u_avatar_url
    FROM photographers p
    INNER JOIN users u ON p.user_id = u.id
    WHERE p.active = 1
  `
    )
    .all() as any[];
  const photographers = rows.map((row) => ({
    id: row.p_id,
    userId: row.p_user_id,
    specialty: row.p_specialty,
    bio: row.p_bio,
    portfolioUrls: JSON.parse(row.p_portfolio_urls),
    rating: row.p_rating,
    active: row.p_active === 1,
    createdAt: row.p_created_at,
    updatedAt: row.p_updated_at,
    user: {
      id: row.u_id,
      name: row.u_name,
      email: row.u_email,
      avatarUrl: row.u_avatar_url,
    },
  }));
  res.json({ success: true, data: photographers });
});
