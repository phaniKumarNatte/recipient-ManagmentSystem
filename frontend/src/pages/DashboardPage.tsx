import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePermissions, type Action } from '../hooks/usePermissions';

const CARDS: Array<{ to: string; title: string; text: string; requires?: Action }> = [
  { to: '/recipients', title: 'Recipients', text: 'Search, filter and manage your recipients.' },
  {
    to: '/import',
    title: 'Bulk import',
    text: 'Upload recipients from CSV, Excel or JSON.',
    requires: 'recipient:import',
  },
  {
    to: '/messages/send',
    title: 'Send message',
    text: 'Send a mock email or SMS to recipients.',
    requires: 'message:send',
  },
  { to: '/deliveries', title: 'Delivery logs', text: 'See every send attempt and its result.' },
];

/** Dashboard with quick links to each feature (Step 88). */
function DashboardPage() {
  const { user } = useAuth();
  const { can } = usePermissions();
  const cards = CARDS.filter((card) => !card.requires || can(card.requires));

  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-1 text-slate-600">Welcome back, {user?.name}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
          >
            <h2 className="font-semibold text-slate-900">{card.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{card.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default DashboardPage;
