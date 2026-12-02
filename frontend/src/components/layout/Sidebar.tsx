import { NavLink } from 'react-router-dom';
import { usePermissions, type Action } from '../../hooks/usePermissions';

interface NavItem {
  to: string;
  label: string;
  /** Only shown when the user has this permission. */
  requires?: Action;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/recipients', label: 'Recipients' },
  { to: '/import', label: 'Import', requires: 'recipient:import' },
  { to: '/messages/send', label: 'Send message', requires: 'message:send' },
  { to: '/deliveries', label: 'Delivery logs' },
];

interface SidebarProps {
  /** Called after a link is clicked, so the mobile menu can close itself. */
  onNavigate?: () => void;
}

/** Main navigation (Step 86). NavLink tells us which link matches the current URL. */
function Sidebar({ onNavigate }: SidebarProps) {
  const { can } = usePermissions();
  const visibleItems = NAV_ITEMS.filter((item) => !item.requires || can(item.requires));

  return (
    <nav aria-label="Main navigation" className="flex h-full flex-col gap-1 p-4">
      <p className="mb-4 px-3 text-lg font-bold text-white">Recipient Manager</p>
      {visibleItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `rounded-md px-3 py-2 text-sm font-medium ${
              isActive
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default Sidebar;
