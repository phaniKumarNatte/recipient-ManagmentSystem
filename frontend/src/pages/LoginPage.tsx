import AuthLayout from '../layouts/AuthLayout';
import LoginForm from '../components/auth/LoginForm';
import { useLoginForm } from '../hooks/useLoginForm';
import { useAuth } from '../hooks/useAuth';

/**
 * Login page: composes the layout, the hook (logic) and the form (markup).
 * No navigate() here: once the user is authenticated, PublicOnlyRoute redirects (Step 79).
 */
function LoginPage() {
  const { login } = useAuth();
  const form = useLoginForm({ submit: login });

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Sign in to Recipient Manager</h1>
      <p className="mt-1 text-sm text-slate-600">Use your work email and password.</p>
      <LoginForm {...form} />
    </AuthLayout>
  );
}

export default LoginPage;
