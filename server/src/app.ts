import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { loadConfig } from './config.js';
import { AppError, errorHandler } from './middleware/errorHandler.js';
import type { Repositories } from './repositories/interfaces.js';
import { createInMemoryRepositories } from './repositories/memory.js';
import { createApiRouter, type DbHealthStatus } from './routes/index.js';

export interface CreateAppOptions {
  repos?: Repositories;
  jwtSecret?: string;
  corsOrigins?: string[];
  bcryptCost?: number;
  enableRateLimit?: boolean;
  checkDbHealth?: () => Promise<DbHealthStatus>;
  enableRequestLogs?: boolean;
}

export function createApp(options: CreateAppOptions = {}) {
  const cfg = loadConfig();
  const repos = options.repos ?? createInMemoryRepositories();
  const jwtSecret = options.jwtSecret ?? cfg.jwtSecret;
  const corsOrigins = options.corsOrigins ?? cfg.corsOrigins;
  const bcryptCost = options.bcryptCost ?? cfg.bcryptCost;
  const checkDbHealth = options.checkDbHealth ?? (async () => 'memory' as const);
  const enableRequestLogs =
    options.enableRequestLogs ?? cfg.nodeEnv !== 'test';

  const app = express();

  // Trust the first reverse proxy (Render/Vercel/Nginx) for accurate client IPs in rate limits
  app.set('trust proxy', 1);

  app.use(
    helmet({
      hsts: {
        maxAge: 31_536_000, // 1 year
        includeSubDomains: true,
        preload: true,
      },
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError(403, 'CORS_FORBIDDEN', 'Origin not allowed by CORS.'));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  // Structured JSON request logs (never log passwords, tokens, phones, or bodies)
  if (enableRequestLogs) {
    app.use((req, res, next) => {
      const requestId = crypto.randomUUID();
      const startNs = process.hrtime.bigint();
      res.setHeader('X-Request-Id', requestId);

      res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
        const logEntry = {
          level: res.statusCode >= 500 ? 'error' : 'info',
          requestId,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
          timestamp: new Date().toISOString(),
        };
        console.log(JSON.stringify(logEntry));
      });
      next();
    });
  }

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(
    '/api',
    createApiRouter({
      repos,
      jwtSecret,
      bcryptCost,
      enableRateLimit: options.enableRateLimit,
      checkDbHealth,
    }),
  );

  app.use((_req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', 'Route not found.'));
  });

  app.use(errorHandler);

  return app;
}
