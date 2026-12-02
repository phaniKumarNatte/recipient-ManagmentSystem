import { Link, Outlet } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import { usePermissions, type Action } from '../hooks/usePermissions';

/**
 * Route guard for pages that need a permission (Step 212).
 * A viewer who types /import into the address bar sees a friendly message, not the page.
 */
function RequireRole({ action }: { action: Action }) {
  const { can } = usePermissions();

  if (!can(action)) {
    return (
      <EmptyState
        title="You don't have access to this page"
        description="Your account can view recipients but not change them. Ask an administrator if you need access."
        action={
          <Link to="/" className="text-sm font-medium text-indigo-700 hover:underline">
            Go to the dashboard
          </Link>
        }
      />
    );
  }

  return <Outlet />;
}

export default RequireRole;
