import { Navigate, Outlet, useLocation, type Location } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Spinner from '../components/ui/Spinner';

interface FromState {
  from?: Location;
}

/**
 * The opposite of ProtectedRoute (Step 79): logged-in users can't see /login.
 * After a successful login, this sends them back to the page they originally wanted.
 */
function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-full items-center justify-center">
        <Spinner label="Checking your session…" className="h-6 w-6" />
      </div>
    );
  }

  if (status === 'authenticated') {
    const from = (location.state as FromState | null)?.from;
    const target = from ? `${from.pathname}${from.search}` : '/';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}

export default PublicOnlyRoute;
