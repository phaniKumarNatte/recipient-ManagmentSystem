import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { AuthUser, LoginRequest, LoginResponse } from '../types/auth.types';

/** POST /auth/login — returns the unwrapped `data` so callers never see the envelope. */
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<ApiSuccess<LoginResponse>>('/auth/login', credentials);
  return response.data.data;
}

/** GET /auth/me — who am I? Used to restore the session after a page reload (Step 75). */
export async function getMe(): Promise<AuthUser> {
  const response = await apiClient.get<ApiSuccess<{ user: AuthUser }>>('/auth/me');
  return response.data.data.user;
}
