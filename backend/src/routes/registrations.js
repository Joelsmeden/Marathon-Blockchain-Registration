import { Router } from 'express';
import { normalizeEmail, validateEmail } from '../validation.js';
import {
  deleteRegistration,
  deleteRegistrationByEmail,
} from '../services/database.js';

const router = Router();

router.delete('/', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const emailError = validateEmail(email);

  if (emailError) {
    return res
      .status(400)
      .json({ error: 'Invalid input', fields: { email: emailError } });
  }

  const deleted = await deleteRegistrationByEmail(email);

  if (!deleted) {
    return res
      .status(404)
      .json({ error: 'No registration found for this email' });
  }

  res.status(204).end();
});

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
