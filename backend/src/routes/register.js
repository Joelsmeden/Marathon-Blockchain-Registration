import { Router } from 'express';
import { validateRegistration } from '../validation.js';
import {
  createRegistrationRef,
  registerTicket,
} from '../services/blockchain.js';
import {
  confirmRegistration,
  createRegistration,
  deleteRegistration,
  getRegistrationByEmail,
  markRegistrationFailed,
} from '../services/database.js';

const router = Router();

router.post('/', async (req, res) => {
  const { isValid, errors, data } = validateRegistration(req.body);

  if (!isValid) {
    return res.status(400).json({ error: 'Invalid input', fields: errors });
  }

  const existing = await getRegistrationByEmail(data.email);

  if (existing && existing.status !== 'failed') {
    return res
      .status(409)
      .json({ error: 'This email is already registered' });
  }

  if (existing) {
    await deleteRegistration(existing.id);
  }

  const registrationRef = createRegistrationRef();
  let registrationId;

  try {
    registrationId = await createRegistration({
      name: data.name,
      email: data.email,
      registrationRef: registrationRef.toString(),
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT') {
      return res
        .status(409)
        .json({ error: 'This email is already registered' });
    }
    throw err;
  }

  try {
    const ticket = await registerTicket(registrationRef);
    await confirmRegistration(registrationId, ticket.ticketId);

    res.status(201).json({ registrationId, ...ticket });
  } catch (err) {
    console.error(
      `Registration ${registrationId} failed on the blockchain:`,
      err.shortMessage || err.message,
    );
    await markRegistrationFailed(registrationId);

    res.status(502).json({
      error: 'The ticket could not be stored on the blockchain. Please try again.',
    });
  }
});

export default router;
