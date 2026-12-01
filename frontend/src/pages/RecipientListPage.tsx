import { Link } from 'react-router-dom';
import RecipientListContent from '../components/recipients/RecipientListContent';
import { recipientColumns } from '../components/recipients/recipientColumns';
import { useRecipients } from '../hooks/useRecipients';

const newRecipientLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700';

/** Recipient list page, loading real data from the API (Phase 14). */
function RecipientListPage() {
  const { items, isLoading, error, reload } = useRecipients();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Recipients</h1>
          {!isLoading && !error ? (
            <p className="mt-1 text-sm text-slate-600">{items.length} recipients</p>
          ) : null}
        </div>
        <Link to="/recipients/new" className={newRecipientLinkClass}>
          New recipient
        </Link>
      </div>

      <div className="mt-6">
        <RecipientListContent
          recipients={items}
          columns={recipientColumns}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          emptyAction={
            <Link to="/recipients/new" className={newRecipientLinkClass}>
              New recipient
            </Link>
          }
        />
      </div>
    </div>
  );
}

export default RecipientListPage;
