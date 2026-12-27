import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { getStatus } from './services/blockchain.js';
import { initDatabase } from './services/database.js';
import registerRouter from './routes/register.js';
import ticketsRouter from './routes/tickets.js';
import registrationsRouter from './routes/registrations.js';

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(import.meta.dirname, '..', '..', 'frontend');

app.use(cors());
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

app.get('/api/health', async (req, res) => {
  try {
    const blockchain = await getStatus();
    res.json({ status: 'ok', blockchain });
  } catch (err) {
    console.error('Health check failed:', err.shortMessage || err.message);
    res.status(503).json({
      status: 'error',
      error: 'The blockchain or the contract cannot be reached',
    });
  }
});

app.use('/api/register', registerRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/registrations', registrationsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;

  if (status === 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
});

await initDatabase();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
