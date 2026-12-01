import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authApi from '../api/auth.api';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/client';
import type { AuthUser, LoginRequest } from '../types/auth.types';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

/** `undefined` default lets useAuth() detect "used outside AuthProvider" (Step 74). */
export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Owns the logged-in user for the whole app (Step 73).
 * Components read it with useAuth() instead of touching localStorage or axios (DIP, Step 83).
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    getStoredToken() ? 'loading' : 'anonymous',
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    const result = await authApi.login(credentials);
    setStoredToken(result.token);
    setUser(result.user);
    setStatus('authenticated');
  }, []);

  // Any 401 from the API (expired/invalid token) logs the user out (Step 77).
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore the session after a page reload (Step 75).
  useEffect(() => {
    if (!getStoredToken()) return;

    let ignore = false;
    authApi
      .getMe()
      .then((me) => {
        if (ignore) return;
        setUser(me);
        setStatus('authenticated');
      })
      .catch(() => {
        if (!ignore) logout();
      });

    return () => {
      ignore = true;
    };
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout }),
    [user, status, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
