import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import RecipientListContent from '../components/recipients/RecipientListContent';
import { recipientColumns } from '../components/recipients/recipientColumns';
import SearchInput from '../components/recipients/SearchInput';
import Pagination from '../components/ui/Pagination';
import { useRecipients } from '../hooks/useRecipients';
import { useDebounce } from '../hooks/useDebounce';

export const RECIPIENTS_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;

const newRecipientLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700';

/** Reads ?page= from the URL safely: anything invalid becomes page 1 (Step 127). */
function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * Recipient list page (Phases 13–16).
 * The URL is the single source of truth for page and search, so links can be shared
 * and the browser's back button works.
 */
function RecipientListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const search = searchParams.get('search') ?? '';

  // What the user is typing right now (changes on every keystroke)…
  const [searchText, setSearchText] = useState(search);
  // …and the value we actually search for (changes 400 ms after typing stops).
  const debouncedSearch = useDebounce(searchText.trim(), SEARCH_DEBOUNCE_MS);
  const lastAppliedSearch = useRef(debouncedSearch);

  // Push the debounced search into the URL, and go back to page 1 (Step 135).
  useEffect(() => {
    if (debouncedSearch === lastAppliedSearch.current) return;
    lastAppliedSearch.current = debouncedSearch;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (debouncedSearch) next.set('search', debouncedSearch);
        else next.delete('search');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [debouncedSearch, setSearchParams]);

  const { items, total, totalPages, isLoading, error, reload } = useRecipients({
    page,
    limit: RECIPIENTS_PAGE_SIZE,
    search,
  });

  function goToPage(nextPage: number) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('page', String(nextPage));
      return next;
    });
  }

  const isFiltered = search !== '';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Recipients</h1>
          {!error ? (
            <p className="mt-1 text-sm text-slate-600">
              {total} {isFiltered ? 'matching ' : ''}recipients
            </p>
          ) : null}
        </div>
        <Link to="/recipients/new" className={newRecipientLinkClass}>
          New recipient
        </Link>
      </div>

      <div className="mt-6">
        <SearchInput value={searchText} onChange={setSearchText} />
      </div>

      <div className="mt-4 space-y-4">
        <RecipientListContent
          recipients={items}
          columns={recipientColumns}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          emptyTitle={isFiltered ? 'No matching recipients' : 'No recipients yet'}
          emptyDescription={
            isFiltered
              ? 'Try a different name or email.'
              : 'Create your first recipient to get started.'
          }
          emptyAction={
            isFiltered ? undefined : (
              <Link to="/recipients/new" className={newRecipientLinkClass}>
                New recipient
              </Link>
            )
          }
        />
        <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
      </div>
    </div>
  );
}

export default RecipientListPage;
