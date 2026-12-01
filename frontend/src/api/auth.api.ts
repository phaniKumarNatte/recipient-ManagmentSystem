import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { LoginRequest, LoginResponse } from '../types/auth.types';

/** POST /auth/login — returns the unwrapped `data` so callers never see the envelope. */
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<ApiSuccess<LoginResponse>>('/auth/login', credentials);
  return response.data.data;
}
