/** Roles a user can have (see backend auth.types.ts). */
export type UserRole = 'admin' | 'viewer';

/** The user object the API returns (never contains the password hash). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}
