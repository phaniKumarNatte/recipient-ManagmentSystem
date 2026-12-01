import { useState } from 'react';
import { useForm, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginFormValues } from '../validation/auth.schema';
import { fakeLogin } from '../mocks/auth.mock';
import type { AuthUser } from '../types/auth.types';

export interface UseLoginFormResult {
  register: UseFormRegister<LoginFormValues>;
  errors: FieldErrors<LoginFormValues>;
  isSubmitting: boolean;
  submitError: string | null;
  loggedInUser: AuthUser | null;
  onSubmit: () => Promise<void>;
}

/**
 * All login form LOGIC lives here (Step 32): validation, submit, loading and error state.
 * SOLID (SRP): the hook owns behavior; LoginForm owns markup; LoginPage composes them.
 */
export function useLoginForm(): UseLoginFormResult {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loggedInUser, setLoggedInUser] = useState<AuthUser | null>(null);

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
      const result = await fakeLogin(values);
      setLoggedInUser(result.user);
    } catch (error: unknown) {
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong');
    }
  });

  return { register, errors, isSubmitting, submitError, loggedInUser, onSubmit };
}
