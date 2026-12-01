import { Schema, model } from 'mongoose';
import { USER_ROLES, type UserRole } from './auth.types';

/** Shape of a user document in MongoDB. */
export interface User {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false → the hash is NOT returned by queries unless we ask for it explicitly.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true, default: 'viewer' },
  },
  { timestamps: true },
);

// Clean JSON for clients: `id` instead of `_id`, no __v, never the password hash.
userSchema.set('toJSON', {
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export const UserModel = model<User>('User', userSchema);
