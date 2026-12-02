import { UserModel, type User } from './auth.model';
import type { PublicUser, UserWithPassword } from './auth.types';

type StoredUser = User & { _id: { toString(): string } };

function toPublicUser(doc: StoredUser): PublicUser {
  return { id: doc._id.toString(), name: doc.name, email: doc.email, role: doc.role };
}

/**
 * The only code that talks to MongoDB about users (Step 164).
 * step1: concrete class; Phase 22 (Step 171) puts an interface in front of it.
 */
export class UserRepository {
  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const doc = await UserModel.findOne({ email }).select('+passwordHash').lean<StoredUser>();
    return doc ? { ...toPublicUser(doc), passwordHash: doc.passwordHash } : null;
  }

  async findById(id: string): Promise<PublicUser | null> {
    const doc = await UserModel.findById(id).lean<StoredUser>();
    return doc ? toPublicUser(doc) : null;
  }
}
