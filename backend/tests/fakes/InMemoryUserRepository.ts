import type { UserRepository } from '../../src/modules/auth/auth.repository';
import type { PublicUser, UserWithPassword } from '../../src/modules/auth/auth.types';

/** In-memory fake of UserRepository for AuthService unit tests (Step 171). */
export class InMemoryUserRepository implements UserRepository {
  private readonly users: UserWithPassword[] = [];

  add(user: UserWithPassword): void {
    this.users.push(user);
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<PublicUser | null> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (!user) return null;
    const { passwordHash: _hash, ...publicUser } = user;
    void _hash;
    return publicUser;
  }
}
