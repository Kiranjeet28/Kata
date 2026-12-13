import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error-handler';
import authRoutes from './routes/auth-routes';
import bookingRoutes from './routes/booking-routes';
import eventRoutes from './routes/event-routes';
import { HttpError } from './utils/http-error';

const app = express();

app.use(helmet());
const allowedOrigins = env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use((_req, _res, next) => {
  next(new HttpError(404, 'Not found'));
});
app.use(errorHandler);

export default app;
