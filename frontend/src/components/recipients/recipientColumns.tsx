import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import type { Column } from '../ui/Table';
import type { Recipient } from '../../types/recipient.types';

/** Column configuration for the recipient table (Step 115). Add a column here, not in Table. */
export const recipientColumns: Column<Recipient>[] = [
  {
    key: 'name',
    header: 'Name',
    render: (recipient) => (
      <Link
        to={`/recipients/${recipient.id}`}
        className="font-medium text-indigo-700 hover:underline"
      >
        {recipient.name}
      </Link>
    ),
  },
  { key: 'email', header: 'Email', render: (recipient) => recipient.email },
  {
    key: 'phone',
    header: 'Phone',
    render: (recipient) => recipient.phone ?? <span className="text-slate-400">—</span>,
  },
  {
    key: 'tags',
    header: 'Tags',
    render: (recipient) =>
      recipient.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {recipient.tags.map((tag) => (
            <Badge key={tag} variant="info">
              {tag}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    key: 'createdAt',
    header: 'Created',
    render: (recipient) => new Date(recipient.createdAt).toLocaleDateString(),
    className: 'whitespace-nowrap',
  },
];
