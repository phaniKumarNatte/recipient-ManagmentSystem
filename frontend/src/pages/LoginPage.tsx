import { useState, type FormEvent } from 'react';
import AuthLayout from '../layouts/AuthLayout';
import TextInput from '../components/ui/TextInput';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';

/** Login page UI (Phase 3): controlled inputs and a submit handler. Validation arrives in Phase 4. */
function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    console.log('Login submitted', { email, passwordLength: password.length });
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Sign in to Recipient Manager</h1>
      <p className="mt-1 text-sm text-slate-600">Use your work email and password.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <TextInput
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordInput
          id="password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" fullWidth>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
