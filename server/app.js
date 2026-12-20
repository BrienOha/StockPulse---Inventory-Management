import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createProductsRouter } from './routes/products.js';
import { createTransactionsRouter } from './routes/transactions.js';
import { AppError } from './utils/AppError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({ inventoryService, checkDb }) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      await checkDb();
      res.json({
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(new AppError('Database connectivity check failed', 503, 'DB_UNAVAILABLE'));
    }
  });

  app.use('/api/products', createProductsRouter(inventoryService));
  app.use('/api/transactions', createTransactionsRouter(inventoryService));

  const clientDistPath = path.resolve(__dirname, '../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use('/api', (_req, _res, next) => {
    next(new AppError('API endpoint not found', 404, 'NOT_FOUND'));
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
        },
      });
    }

    if (err?.code === '23505') {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_RECORD',
          message: 'A record with the same unique identifier already exists',
        },
      });
    }

    if (err?.code === '23514') {
      return res.status(400).json({
        error: {
          code: 'CONSTRAINT_VIOLATION',
          message: 'Input violates a database integrity constraint',
        },
      });
    }

    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON',
        },
      });
    }

    console.error('[Server Error]', err);
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred',
      },
    });
  });

  return app;
}
