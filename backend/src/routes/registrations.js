import { Router } from 'express';
import { deleteRegistration } from '../services/database.js';

const router = Router();

router.delete('/:id', async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res
      .status(400)
      .json({ error: 'Registration ID must be a positive whole number' });
  }

  const deleted = await deleteRegistration(Number(req.params.id));

  if (!deleted) {
    return res.status(404).json({ error: 'Registration not found' });
  }

  res.status(204).end();
});

export default router;
