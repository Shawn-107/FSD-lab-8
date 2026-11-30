import cors from 'cors';
import express from 'express';
import { itemRoutes } from './routes/items.js';

export function createApp(store, origin = 'http://127.0.0.1:5180') {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin }));
  app.use(express.json({ limit: '16kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: 'SQLite' }));
  app.use('/api/items', itemRoutes(store));
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    if (error.status === 413) return res.status(413).json({ message: 'Request is too large.' });
    if (error.errcode === 2067) {
      return res.status(409).json({ message: 'This product, vendor, and version already exist in this environment.' });
    }
    console.error(error);
    return res.status(500).json({ message: 'Database operation failed.' });
  });
  return app;
}
