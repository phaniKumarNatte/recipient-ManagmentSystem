import { Link, useSearchParams } from 'react-router-dom';
import RecipientListContent from '../components/recipients/RecipientListContent';
import { recipientColumns } from '../components/recipients/recipientColumns';
import Pagination from '../components/ui/Pagination';
import { useRecipients } from '../hooks/useRecipients';

export const RECIPIENTS_PAGE_SIZE = 10;

const newRecipientLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700';

/** Reads ?page= from the URL safely: anything invalid becomes page 1 (Step 127). */
function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/** Recipient list page with pagination stored in the URL (Phase 15). */
function RecipientListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));

  const { items, total, totalPages, isLoading, error, reload } = useRecipients({
    page,
    limit: RECIPIENTS_PAGE_SIZE,
  });

  function goToPage(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Recipients</h1>
          {!error ? <p className="mt-1 text-sm text-slate-600">{total} recipients</p> : null}
        </div>
        <Link to="/recipients/new" className={newRecipientLinkClass}>
          New recipient
        </Link>
      </div>

      <div className="mt-6 space-y-4">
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
        <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
      </div>
    </div>
  );
}

export default RecipientListPage;
