import { Router } from 'express';
import { authenticate } from '../../shared/middlewares/auth';
import { validate } from '../../shared/middlewares/validate';
import { loginRateLimiter } from '../../shared/middlewares/rateLimit';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { loginSchema } from './auth.validation';
import type { AuthController } from './auth.controller';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post(
    '/login',
    loginRateLimiter,
    validate({ body: loginSchema }),
    asyncHandler(controller.login),
  );
  router.get('/me', authenticate, asyncHandler(controller.me));
  return router;
}
