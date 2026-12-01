import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import {
  createRecipient,
  deleteRecipient,
  getRecipientById,
  getRecipientTags,
  listRecipients,
  updateRecipient,
} from './recipient.controller';

export const recipientRoutes = Router();

// Every recipient route requires a logged-in user.
recipientRoutes.use(authenticate);

recipientRoutes.get('/', listRecipients);
// Must be registered BEFORE '/:id', otherwise Express would treat "tags" as an id.
recipientRoutes.get('/tags', getRecipientTags);
recipientRoutes.get('/:id', getRecipientById);
recipientRoutes.post('/', createRecipient);
recipientRoutes.patch('/:id', updateRecipient);
recipientRoutes.delete('/:id', deleteRecipient);
