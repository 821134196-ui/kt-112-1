import express from 'express';
import cors from 'cors';
import { initDB } from './db';
import { authRouter } from './routes/auth';
import { packageRouter } from './routes/packages';
import { bookingRouter } from './routes/bookings';
import { orderRouter } from './routes/orders';
import { deliveryRouter } from './routes/delivery';
import { portalRouter } from './routes/portal';
import { adminRouter } from './routes/admin';

initDB();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/api/auth', authRouter);
app.use('/api/packages', packageRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/orders', orderRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/portal', portalRouter);
app.use('/api/admin', adminRouter);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({ success: false, error: err.message || '服务器内部错误' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`[Studio API] running on http://localhost:${PORT}`);
});
