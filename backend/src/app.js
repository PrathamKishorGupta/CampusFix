import express from 'express';
import { createTicketController } from './controllers/ticketController.js';
import { requireStaff } from './middleware/requireStaff.js';
import { ticketRoutes } from './routes/ticketRoutes.js';

export function createApp({ model, staffKey, checkDatabase, frontendOrigin }) {
  const app = express();
  app.disable('x-powered-by');

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (frontendOrigin && req.get('origin') === frontendOrigin) {
      res.vary('Origin');
      res.set('Access-Control-Allow-Origin', frontendOrigin);
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '8kb' }));
  app.get('/api/health', async (_req, res) => {
    try {
      await checkDatabase();
      res.json({ ok: true, database: 'connected' });
    } catch {
      res.status(503).json({ ok: false, message: 'Database temporarily unavailable.' });
    }
  });
  app.use('/api', ticketRoutes(createTicketController(model), requireStaff(staffKey)));
  app.use((_req, res) => res.status(404).json({ message: 'API route not found.' }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Send valid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
    if (error.code === 11000) return res.status(409).json({ message: 'Could not create a unique reference. Please retry.' });
    console.error('CampusFix API error:', error.name);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
