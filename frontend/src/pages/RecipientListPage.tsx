import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import RecipientListContent from '../components/recipients/RecipientListContent';
import { recipientColumns } from '../components/recipients/recipientColumns';
import SearchInput from '../components/recipients/SearchInput';
import RecipientFilters from '../components/recipients/RecipientFilters';
import Pagination from '../components/ui/Pagination';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import type { Column } from '../components/ui/Table';
import { useDeleteRecipient } from '../hooks/useDeleteRecipient';
import { usePermissions } from '../hooks/usePermissions';
import { useRecipients } from '../hooks/useRecipients';
import { useDebounce } from '../hooks/useDebounce';
import { getRecipientTags } from '../api/recipients.api';
import type { Recipient, RecipientFilterValues } from '../types/recipient.types';

export const RECIPIENTS_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;
const FILTER_KEYS = ['search', 'tag', 'createdFrom', 'createdTo'] as const;

const newRecipientLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700';

/** Reads ?page= from the URL safely: anything invalid becomes page 1 (Step 127). */
function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * Recipient list page (Phases 13–17).
 * The URL is the single source of truth for page, search and filters (Step 141),
 * so a filtered view can be bookmarked or shared, and the back button works.
 */
function RecipientListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const search = searchParams.get('search') ?? '';
  const filters: RecipientFilterValues = {
    tag: searchParams.get('tag') ?? '',
    createdFrom: searchParams.get('createdFrom') ?? '',
    createdTo: searchParams.get('createdTo') ?? '',
  };

  // --- Search: typed text vs. debounced value (Phase 16) -------------------------------
  const [searchText, setSearchText] = useState(search);
  const debouncedSearch = useDebounce(searchText.trim(), SEARCH_DEBOUNCE_MS);
  const previousDebouncedSearch = useRef(debouncedSearch);

  // Only act when the DEBOUNCED value really changes. (The effect can also re-run because
  // setSearchParams changes identity when the URL changes — that must not re-apply an old search.)
  useEffect(() => {
    if (debouncedSearch === previousDebouncedSearch.current) return;
    previousDebouncedSearch.current = debouncedSearch;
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

  // --- Tag options for the filter dropdown (Step 140) -----------------------------------
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  useEffect(() => {
    let ignore = false;
    getRecipientTags()
      .then((tags) => {
        if (!ignore) setTagOptions(tags);
      })
      .catch(() => {
        // The dropdown simply stays empty; the list itself still works.
      });
    return () => {
      ignore = true;
    };
  }, []);

  // --- Data -----------------------------------------------------------------------------
  const dateRangeInvalid =
    filters.createdFrom !== '' &&
    filters.createdTo !== '' &&
    filters.createdFrom > filters.createdTo;

  const { items, total, totalPages, isLoading, error, reload } = useRecipients({
    page,
    limit: RECIPIENTS_PAGE_SIZE,
    search,
    tag: filters.tag,
    // Don't send an impossible range: the form already shows the problem.
    createdFrom: dateRangeInvalid ? '' : filters.createdFrom,
    createdTo: dateRangeInvalid ? '' : filters.createdTo,
  });

  // --- Delete (Steps 153–154) ----------------------------------------------------------
  const itemCount = items.length;
  const handleDeleted = useCallback(() => {
    // Deleting the last row of a page: go back one page instead of showing an empty page.
    if (itemCount === 1 && page > 1) {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set('page', String(page - 1));
        return next;
      });
    } else {
      reload();
    }
  }, [itemCount, page, reload, setSearchParams]);
  const deletion = useDeleteRecipient(handleDeleted);
  const { requestDelete } = deletion;

  // --- Permissions (Step 212): viewers see the list but no write actions -----------------
  const { can } = usePermissions();
  const canCreate = can('recipient:create');
  const canDelete = can('recipient:delete');

  // The table config + one extra column. Table itself doesn't change (OCP, Step 114).
  const columns = useMemo<Column<Recipient>[]>(
    () => [
      ...recipientColumns,
      ...(!canDelete
        ? []
        : [
            {
              key: 'actions',
              header: 'Actions',
              className: 'text-right',
              render: (recipient: Recipient) => (
                <Button
                  variant="ghost"
                  className="text-red-600"
                  aria-label={`Delete ${recipient.name}`}
                  onClick={() => requestDelete(recipient)}
                >
                  Delete
                </Button>
              ),
            },
          ]),
    ],
    [requestDelete, canDelete],
  );

  // --- URL updates ----------------------------------------------------------------------
  function goToPage(nextPage: number) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('page', String(nextPage));
      return next;
    });
  }

  function changeFilters(changes: Partial<RecipientFilterValues>) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.delete('page'); // new filters → back to the first page
      return next;
    });
  }

  function clearFilters() {
    setSearchText('');
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const key of FILTER_KEYS) next.delete(key);
      next.delete('page');
      return next;
    });
  }

  const isFiltered = FILTER_KEYS.some((key) => searchParams.get(key));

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
        {canCreate ? (
          <Link to="/recipients/new" className={newRecipientLinkClass}>
            New recipient
          </Link>
        ) : null}
      </div>

      <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <SearchInput value={searchText} onChange={setSearchText} />
        <RecipientFilters
          values={filters}
          tagOptions={tagOptions}
          onChange={changeFilters}
          onClear={clearFilters}
          canClear={isFiltered || searchText !== ''}
        />
      </div>

      <div className="mt-4 space-y-4">
        <RecipientListContent
          recipients={items}
          columns={columns}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          emptyTitle={isFiltered ? 'No matching recipients' : 'No recipients yet'}
          emptyDescription={
            isFiltered
              ? 'Try a different search or clear the filters.'
              : 'Create your first recipient to get started.'
          }
          emptyAction={
            isFiltered || !canCreate ? undefined : (
              <Link to="/recipients/new" className={newRecipientLinkClass}>
                New recipient
              </Link>
            )
          }
        />
        <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
      </div>

      <ConfirmDialog
        isOpen={deletion.pending !== null}
        title="Delete recipient?"
        message={`${deletion.pending?.name ?? 'This recipient'} will be removed from your lists. Their delivery history is kept.`}
        isConfirming={deletion.isDeleting}
        onConfirm={() => void deletion.confirm()}
        onCancel={deletion.cancel}
      />
    </div>
  );
}

export default RecipientListPage;
