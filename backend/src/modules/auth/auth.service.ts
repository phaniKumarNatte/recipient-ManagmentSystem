import type { UserRepository } from './auth.repository';
import { comparePassword } from '../../shared/utils/password';
import { signAccessToken } from '../../shared/utils/jwt';
import { unauthorized } from '../../shared/utils/ApiError';
import type { LoginResult, PublicUser } from './auth.types';
import type { LoginInput } from './auth.validation';

/**
 * A real bcrypt hash of a random string. Comparing against it when the email doesn't exist
 * makes "unknown email" take as long as "wrong password" (timing defense, Step 54).
 */
const DUMMY_HASH = '$2b$10$Yhbo/mFaE9SDfGcukiM3VO.4G0Cb/v8IS.C.TCq7QDCvDG8BRMMe6';

/** Authentication rules (Step 164): check credentials, issue tokens, read the current user. */
export class AuthService {
  /** DIP (Step 171): depends on the UserRepository interface, injected from outside. */
  constructor(private readonly users: UserRepository) {}

  async login({ email, password }: LoginInput): Promise<LoginResult> {
    const user = await this.users.findByEmailWithPassword(email);

    // Always run bcrypt and always use the same message: no user enumeration.
    const passwordMatches = await comparePassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordMatches) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const { passwordHash: _hash, ...publicUser } = user;
    void _hash;
    return {
      token: signAccessToken({ sub: publicUser.id, role: publicUser.role }),
      user: publicUser,
    };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    // The token is valid but the user was deleted.
    if (!user) throw unauthorized('User no longer exists');
    return user;
  }
}
