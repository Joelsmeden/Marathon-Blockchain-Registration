import { Router } from 'express';
import { getAllTickets, getTicket } from '../services/blockchain.js';

const router = Router();

const BLOCKCHAIN_ERROR = {
  error: 'The tickets could not be read from the blockchain. Please try again.',
};

router.get('/', async (req, res) => {
  try {
    const tickets = await getAllTickets();
    res.json({ count: tickets.length, tickets });
  } catch (err) {
    console.error('Reading tickets failed:', err.shortMessage || err.message);
    res.status(502).json(BLOCKCHAIN_ERROR);
  }
});

router.get('/:id', async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res
      .status(400)
      .json({ error: 'Ticket ID must be a positive whole number' });
  }

  const ticketId = Number(req.params.id);

  try {
    const ticket = await getTicket(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(ticket);
  } catch (err) {
    console.error(
      `Reading ticket ${ticketId} failed:`,
      err.shortMessage || err.message,
    );
    res.status(502).json(BLOCKCHAIN_ERROR);
  }
});

export default router;
