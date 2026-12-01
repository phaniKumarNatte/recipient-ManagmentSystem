import { NavLink } from 'react-router-dom';

export interface NavItem {
  to: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/recipients', label: 'Recipients' },
  { to: '/import', label: 'Import' },
  { to: '/messages/send', label: 'Send message' },
  { to: '/deliveries', label: 'Delivery logs' },
];

interface SidebarProps {
  /** Called after a link is clicked, so the mobile menu can close itself. */
  onNavigate?: () => void;
}

/** Main navigation (Step 86). NavLink tells us which link matches the current URL. */
function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <nav aria-label="Main navigation" className="flex h-full flex-col gap-1 p-4">
      <p className="mb-4 px-3 text-lg font-bold text-white">Recipient Manager</p>
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `rounded-md px-3 py-2 text-sm font-medium ${
              isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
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
