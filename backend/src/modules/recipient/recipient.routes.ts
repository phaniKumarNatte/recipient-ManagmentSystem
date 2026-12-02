import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { validate } from '../../shared/middlewares/validate';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import type { RecipientController } from './recipient.controller';
import {
  createRecipientSchema,
  listRecipientsQuerySchema,
  recipientIdParamsSchema,
  updateRecipientSchema,
} from './recipient.validation';

/**
 * Each route now reads like a sentence (Step 163):
 * "authenticate → validate the input → run the controller".
 */
export function createRecipientRouter(controller: RecipientController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', validate({ query: listRecipientsQuerySchema }), asyncHandler(controller.list));
  // Must be registered BEFORE '/:id', otherwise Express would treat "tags" as an id.
  router.get('/tags', asyncHandler(controller.getTags));
  router.get('/:id', validate({ params: recipientIdParamsSchema }), asyncHandler(controller.getById));
  router.post('/', validate({ body: createRecipientSchema }), asyncHandler(controller.create));
  router.patch(
    '/:id',
    validate({ params: recipientIdParamsSchema, body: updateRecipientSchema }),
    asyncHandler(controller.update),
  );
  router.delete('/:id', validate({ params: recipientIdParamsSchema }), asyncHandler(controller.remove));

  return router;
}
