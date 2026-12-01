import { Link } from 'react-router-dom';
import RecipientListContent from '../components/recipients/RecipientListContent';
import { recipientColumns } from '../components/recipients/recipientColumns';
import { mockRecipients } from '../mocks/recipients.mock';

const newRecipientLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700';

/** Recipient list page (Phase 13): shows mock data until the API is connected in Phase 14. */
function RecipientListPage() {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Recipients</h1>
          <p className="mt-1 text-sm text-slate-600">{mockRecipients.length} recipients</p>
        </div>
        <Link to="/recipients/new" className={newRecipientLinkClass}>
          New recipient
        </Link>
      </div>

      <div className="mt-6">
        <RecipientListContent
          recipients={mockRecipients}
          columns={recipientColumns}
          isLoading={false}
          error={null}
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
