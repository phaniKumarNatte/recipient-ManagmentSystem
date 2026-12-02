import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { validate } from '../../shared/middlewares/validate';
import { requireRole } from '../../shared/middlewares/roleCheck';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { sendMessageSchema } from './channel.validation';
import type { ChannelController } from './channel.controller';

export function createChannelRouter(controller: ChannelController): Router {
  const router = Router();
  router.post(
    '/send',
    authenticate,
    requireRole('admin'),
    validate({ body: sendMessageSchema }),
    asyncHandler(controller.send),
  );
  return router;
}
