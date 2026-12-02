import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './shared/config';
import { requestLogger } from './shared/middlewares/requestLogger';
import { requestId } from './shared/middlewares/requestId';
import { errorHandler, notFoundHandler } from './shared/middlewares/errorHandler';
import { getDatabaseState } from './shared/db/connect';
import { authRoutes } from './modules/auth';
import { recipientRoutes } from './modules/recipient';
import { importRoutes } from './modules/import';
import { messageRoutes } from './modules/channel';
import { deliveryRoutes } from './modules/delivery';

/**
 * app.ts builds the Express app but does NOT call listen() (Step 38).
 * That lets Supertest import the app in tests without opening a port.
 * Middleware order matters: parsers → routes → 404 → error handler.
 */
export const app: Express = express();

// Security headers (Step 231): hides 'X-Powered-By', adds CSP, HSTS, nosniff, etc.
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));
app.use(requestId);
app.use(requestLogger);

// Health check (Steps 40 and 43)
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      db: getDatabaseState(),
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// Feature routes
app.use('/api/auth', authRoutes);
app.use('/api/recipients', recipientRoutes);
app.use('/api/imports', importRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/deliveries', deliveryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
