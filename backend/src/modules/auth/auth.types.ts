/** `as const` gives us both a runtime list (for Mongoose/Zod enums) and a union type. */
export const USER_ROLES = ['admin', 'viewer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** The user data we are allowed to send to clients (never the password hash). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

/** Internal only: a user together with the password hash, needed to check a login. */
export interface UserWithPassword extends PublicUser {
  passwordHash: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}
