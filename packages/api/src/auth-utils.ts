import jwt from 'jsonwebtoken';
import { db } from './db';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'studio-jwt-secret-dev';

export interface JwtPayload {
  userId: number;
  role: 'customer' | 'photographer' | 'admin';
  email: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export function authMiddleware(requiredRoles?: Array<'customer' | 'photographer' | 'admin'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: '未提供认证令牌' });
      return;
    }
    const token = header.slice(7);
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ success: false, error: '令牌无效或已过期' });
      return;
    }
    if (requiredRoles && !requiredRoles.includes(payload.role)) {
      res.status(403).json({ success: false, error: '权限不足' });
      return;
    }
    const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(payload.userId);
    if (!user) {
      res.status(401).json({ success: false, error: '用户不存在' });
      return;
    }
    req.user = payload;
    next();
  };
}
