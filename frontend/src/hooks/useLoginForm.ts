import { useState } from 'react';
import { useForm, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginFormValues } from '../validation/auth.schema';
import { login } from '../api/auth.api';
import { setStoredToken } from '../api/client';
import { getErrorMessage } from '../api/errors';
import type { AuthUser } from '../types/auth.types';

export interface UseLoginFormOptions {
  /** Called after a successful login, e.g. to navigate to the dashboard. */
  onSuccess?: (user: AuthUser) => void;
}

export interface UseLoginFormResult {
  register: UseFormRegister<LoginFormValues>;
  errors: FieldErrors<LoginFormValues>;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: () => Promise<void>;
}

/**
 * All login form LOGIC lives here (Step 32): validation, submit, loading and error state.
 * SOLID (SRP): the hook owns behavior; LoginForm owns markup; LoginPage composes them.
 */
export function useLoginForm({ onSuccess }: UseLoginFormOptions = {}): UseLoginFormResult {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const result = await login(values);
      // Temporary storage until AuthContext owns the session (Phase 8).
      setStoredToken(result.token);
      onSuccess?.(result.user);
    } catch (error: unknown) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return { register, errors, isSubmitting, submitError, onSubmit };
}
