import { useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import LoginForm from '../components/auth/LoginForm';
import { useLoginForm } from '../hooks/useLoginForm';

/** Login page: composes the layout, the hook (logic) and the form (markup). */
function LoginPage() {
  const navigate = useNavigate();
  const form = useLoginForm({
    onSuccess: () => navigate('/', { replace: true }),
  });

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Sign in to Recipient Manager</h1>
      <p className="mt-1 text-sm text-slate-600">Use your work email and password.</p>
      <LoginForm {...form} />
    </AuthLayout>
  );
}

export default LoginPage;
