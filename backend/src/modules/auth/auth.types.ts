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

export interface LoginResult {
  token: string;
  user: PublicUser;
}
