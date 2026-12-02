import { MongoRecipientRepository } from './recipient.repository';
import { RecipientService } from './recipient.service';
import { RecipientController } from './recipient.controller';
import { createRecipientRouter } from './recipient.routes';
import { consentRepository } from '../consent';

/*
 * Manual wiring ("composition root") for the recipient module (Step 163).
 * This is the one place that decides which objects are created and how they connect.
 * No dependency-injection library — just `new`.
 */
const recipientRepository = new MongoRecipientRepository();
const recipientService = new RecipientService(recipientRepository, consentRepository);
const recipientController = new RecipientController(recipientService);

// Public API of the recipient module: other code imports from here, never from internal files.
export const recipientRoutes = createRecipientRouter(recipientController);
export { recipientService };
export { RecipientService } from './recipient.service';
export { createRecipientSchema } from './recipient.validation';
export type { CreateRecipientInput } from './recipient.validation';
export type { Recipient, IRecipientService } from './recipient.types';
export type { RecipientRepository } from './recipient.repository';
