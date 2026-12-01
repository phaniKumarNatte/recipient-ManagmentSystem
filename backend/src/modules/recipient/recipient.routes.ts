import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { createRecipient, listRecipients } from './recipient.controller';

export const recipientRoutes = Router();

// Every recipient route requires a logged-in user.
recipientRoutes.use(authenticate);

recipientRoutes.get('/', listRecipients);
recipientRoutes.post('/', createRecipient);
