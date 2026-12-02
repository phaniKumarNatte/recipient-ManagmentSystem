import { UserModel, type User } from './auth.model';
import type { PublicUser, UserWithPassword } from './auth.types';

/** SOLID (DIP, Step 171): what AuthService needs from user storage — nothing more. */
export interface UserRepository {
  findByEmailWithPassword(email: string): Promise<UserWithPassword | null>;
  findById(id: string): Promise<PublicUser | null>;
}

type StoredUser = User & { _id: { toString(): string } };

function toPublicUser(doc: StoredUser): PublicUser {
  return { id: doc._id.toString(), name: doc.name, email: doc.email, role: doc.role };
}

/** MongoDB implementation of UserRepository (Steps 164, 171). */
export class MongoUserRepository implements UserRepository {
  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const doc = await UserModel.findOne({ email }).select('+passwordHash').lean<StoredUser>();
    return doc ? { ...toPublicUser(doc), passwordHash: doc.passwordHash } : null;
  }

  async findById(id: string): Promise<PublicUser | null> {
    const doc = await UserModel.findById(id).lean<StoredUser>();
    return doc ? toPublicUser(doc) : null;
  }
}
