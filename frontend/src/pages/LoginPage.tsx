import AuthLayout from '../layouts/AuthLayout';
import LoginForm from '../components/auth/LoginForm';
import Alert from '../components/ui/Alert';
import { useLoginForm } from '../hooks/useLoginForm';

/** Login page (Step 32): composes the layout, the hook (logic) and the form (markup). */
function LoginPage() {
  const { loggedInUser, ...formProps } = useLoginForm();

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Sign in to Recipient Manager</h1>
      <p className="mt-1 text-sm text-slate-600">Use your work email and password.</p>

      {/* Temporary success message until we redirect to the dashboard (Step 66). */}
      {loggedInUser ? (
        <div className="mt-6">
          <Alert variant="success">Welcome back, {loggedInUser.name}!</Alert>
        </div>
      ) : null}

      <LoginForm {...formProps} />
    </AuthLayout>
  );
}

export default LoginPage;
