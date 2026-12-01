import { useState } from 'react';
import { useForm, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginFormValues } from '../validation/auth.schema';
import { getErrorMessage } from '../api/errors';

export interface UseLoginFormOptions {
  /** What to do with valid credentials. LoginPage passes `login` from useAuth(). */
  submit: (values: LoginFormValues) => Promise<void>;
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
 * SOLID (DIP, Step 83): the hook receives `submit` instead of importing the API or storage itself.
 */
export function useLoginForm({ submit }: UseLoginFormOptions): UseLoginFormResult {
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
      await submit(values);
    } catch (error: unknown) {
      setSubmitError(getErrorMessage(error));
    }
  });

  return { register, errors, isSubmitting, submitError, onSubmit };
}
