import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';

interface HeaderProps {
  onOpenMenu: () => void;
}

/** Top bar with the current user and the logout button (Step 87). */
function Header({ onOpenMenu }: HeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 fill-current">
          <path d="M3 5h14v2H3V5zm0 4h14v2H3V9zm0 4h14v2H3v-2z" />
        </svg>
      </button>

      <div className="ml-auto flex items-center gap-3">
        {user ? (
          <span className="text-sm text-slate-700">
            {user.name}{' '}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {user.role}
            </span>
          </span>
        ) : null}
        <Button variant="secondary" onClick={logout}>
          Log out
        </Button>
      </div>
    </header>
  );
}

export default Header;
