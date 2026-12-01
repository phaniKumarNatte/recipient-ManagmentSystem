import { useAuth } from '../hooks/useAuth';
import Button from '../components/ui/Button';

/** Placeholder dashboard. The logout button moves into the Header in Phase 9. */
function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2 text-slate-600">
        Signed in as {user?.name} ({user?.role})
      </p>
      <Button variant="secondary" className="mt-4" onClick={logout}>
        Log out
      </Button>
    </main>
  );
}

export default DashboardPage;
