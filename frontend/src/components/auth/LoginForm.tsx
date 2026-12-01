import TextInput from '../ui/TextInput';
import PasswordInput from '../ui/PasswordInput';
import Button from '../ui/Button';
import Alert from '../ui/Alert';
import type { UseLoginFormResult } from '../../hooks/useLoginForm';

export type LoginFormProps = Omit<UseLoginFormResult, 'loggedInUser'>;

/** Presentational login form (Step 32): it only renders what the hook gives it. */
function LoginForm({ register, errors, isSubmitting, submitError, onSubmit }: LoginFormProps) {
  return (
    <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
      {submitError ? <Alert variant="error">{submitError}</Alert> : null}

      <TextInput
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <PasswordInput
        id="password"
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Signing in…">
        Sign in
      </Button>
    </form>
  );
}

export default LoginForm;
