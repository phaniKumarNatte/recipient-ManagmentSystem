import type { NextFunction, Request, Response } from 'express';
import { UserModel } from './auth.model';
import { loginSchema } from './auth.validation';
import type { LoginResult, PublicUser, UserRole } from './auth.types';
import { comparePassword } from '../../shared/utils/password';
import { signAccessToken } from '../../shared/utils/jwt';

/**
 * A real bcrypt hash of a random string. Comparing against it when the email doesn't exist
 * makes "unknown email" take as long as "wrong password" (timing defense, Step 54).
 */
const DUMMY_HASH = '$2b$10$Yhbo/mFaE9SDfGcukiM3VO.4G0Cb/v8IS.C.TCq7QDCvDG8BRMMe6';

/**
 * POST /api/auth/login (Steps 52–54)
 *
 * NOTE: this controller is intentionally simple. It validates, queries the model, checks the
 * password and signs the token all in one place. We split these responsibilities in Step 164 (SRP)
 * and Step 171 (DIP), after we have seen the problem on the recipient module.
 */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: parsed.error.flatten().fieldErrors,
        },
      });
      return;
    }

    const { email, password } = parsed.data;
    const user = await UserModel.findOne({ email }).select('+passwordHash');

    // Always run bcrypt, even when the user doesn't exist, and always send the same message,
    // so attackers can't learn which emails are registered (no user enumeration).
    const passwordMatches = await comparePassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordMatches) {
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      });
      return;
    }

    const publicUser: PublicUser = {
      id: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
    };
    const result: LoginResult = {
      token: signAccessToken({ sub: publicUser.id, role: publicUser.role }),
      user: publicUser,
    };

    res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/auth/me (Step 71) — the first protected route.
 * The authenticate middleware has already verified the token and set req.user.
 */
export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user ? await UserModel.findById(req.user.id) : null;
    if (!user) {
      // The token is valid but the user was deleted.
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User no longer exists' },
      });
      return;
    }

    const publicUser: PublicUser = {
      id: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    res.status(200).json({ success: true, data: { user: publicUser } });
  } catch (error: unknown) {
    next(error);
  }
}
