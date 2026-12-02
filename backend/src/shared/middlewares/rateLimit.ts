import { rateLimit } from 'express-rate-limit';
import { config } from '../config';
import type { ApiErrorBody } from '../types/common';

/**
 * Brute-force protection for the login endpoint (Step 231):
 * at most 10 attempts per IP address every 15 minutes → 429 Too Many Requests.
 * Tests use a much higher limit so the test suite can log in many times.
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 10,
  standardHeaders: 'draft-7', // sends RateLimit-* headers so clients know when to retry
  legacyHeaders: false,
  handler: (_req, res) => {
    const body: ApiErrorBody = {
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many login attempts. Please try again in 15 minutes.',
      },
    };
    res.status(429).json(body);
  },
});
