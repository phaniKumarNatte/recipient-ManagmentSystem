import { UserModel, type User } from './auth.model';
import type { PublicUser, UserRole, UserWithPassword } from './auth.types';
import type { RoleReader } from '../../shared/middlewares/roleCheck';

/** SOLID (DIP, Step 171): what AuthService needs from user storage — nothing more. */
export interface UserRepository {
  findByEmailWithPassword(email: string): Promise<UserWithPassword | null>;
  findById(id: string): Promise<PublicUser | null>;
}

type StoredUser = User & { _id: { toString(): string } };

function toPublicUser(doc: StoredUser): PublicUser {
  return { id: doc._id.toString(), name: doc.name, email: doc.email, role: doc.role };
}

/**
 * MongoDB implementation (Steps 164, 171, 221). One class can implement SEVERAL small interfaces:
 * AuthService sees it as a UserRepository, the role check sees it as a RoleReader (ISP).
 */
export class MongoUserRepository implements UserRepository, RoleReader {
  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const doc = await UserModel.findOne({ email }).select('+passwordHash').lean<StoredUser>();
    return doc ? { ...toPublicUser(doc), passwordHash: doc.passwordHash } : null;
  }

  async findById(id: string): Promise<PublicUser | null> {
    const doc = await UserModel.findById(id).lean<StoredUser>();
    return doc ? toPublicUser(doc) : null;
  }

  async getUserRole(userId: string): Promise<UserRole | null> {
    const doc = await UserModel.findById(userId, { role: 1 }).lean<{ role: UserRole }>();
    return doc ? doc.role : null;
  }
}
