import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { validate } from '../../shared/middlewares/validate';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { listDeliveriesQuerySchema } from './delivery.validation';
import type { DeliveryController } from './delivery.controller';

export function createDeliveryRouter(controller: DeliveryController): Router {
  const router = Router();
  router.get(
    '/',
    authenticate,
    validate({ query: listDeliveriesQuerySchema }),
    asyncHandler(controller.list),
  );
  return router;
}
