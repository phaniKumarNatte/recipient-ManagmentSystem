import type { Request, Response } from 'express';
import type { AuthService } from './auth.service';
import type { LoginInput } from './auth.validation';
import { unauthorized } from '../../shared/utils/ApiError';

/** Thin auth controller (Step 164): HTTP in, service call, HTTP out. */
export class AuthController {
  constructor(private readonly service: AuthService) {}

  /** POST /api/auth/login */
  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.login(req.body as LoginInput);
    res.status(200).json({ success: true, data: result });
  };

  /** GET /api/auth/me — authenticate has already set req.user */
  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw unauthorized();
    const user = await this.service.getCurrentUser(req.user.id);
    res.status(200).json({ success: true, data: { user } });
  };
}
