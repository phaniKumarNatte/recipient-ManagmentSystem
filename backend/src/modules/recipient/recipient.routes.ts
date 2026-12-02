import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { validate } from '../../shared/middlewares/validate';
import { requireRole } from '../../shared/middlewares/roleCheck';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import type { RecipientController } from './recipient.controller';
import {
  createRecipientSchema,
  listRecipientsQuerySchema,
  recipientIdParamsSchema,
  updateRecipientSchema,
} from './recipient.validation';

/**
 * Each route reads like a sentence (Steps 163, 211):
 * "authenticate → (check the role) → validate the input → run the controller".
 * Everyone logged in can READ; only admins can WRITE.
 */
export function createRecipientRouter(controller: RecipientController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', validate({ query: listRecipientsQuerySchema }), asyncHandler(controller.list));
  // Must be registered BEFORE '/:id', otherwise Express would treat "tags" as an id.
  router.get('/tags', asyncHandler(controller.getTags));
  router.get('/:id', validate({ params: recipientIdParamsSchema }), asyncHandler(controller.getById));
  const adminOnly = requireRole('admin');
  router.post('/', adminOnly, validate({ body: createRecipientSchema }), asyncHandler(controller.create));
  router.patch(
    '/:id',
    adminOnly,
    validate({ params: recipientIdParamsSchema, body: updateRecipientSchema }),
    asyncHandler(controller.update),
  );
  router.delete(
    '/:id',
    adminOnly,
    validate({ params: recipientIdParamsSchema }),
    asyncHandler(controller.remove),
  );

  return router;
}
