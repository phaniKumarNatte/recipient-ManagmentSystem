interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Max number of page buttons to show around the current page. */
  maxButtons?: number;
}

/** Works out which page numbers to show, e.g. [3,4,5,6,7] around page 5. */
function visiblePages(page: number, totalPages: number, maxButtons: number): number[] {
  const half = Math.floor(maxButtons / 2);
  let start = Math.max(1, page - half);
  const end = Math.min(totalPages, start + maxButtons - 1);
  start = Math.max(1, end - maxButtons + 1);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

/** Reusable Previous / 1 2 3 / Next control (Step 126). It doesn't know what it paginates. */
function Pagination({ page, totalPages, onPageChange, maxButtons = 5 }: PaginationProps) {
  if (totalPages <= 1) return null;

  const buttonClass =
    'min-w-9 rounded-md border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        className={`${buttonClass} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>

      {visiblePages(page, totalPages, maxButtons).map((pageNumber) => {
        const isCurrent = pageNumber === page;
        return (
          <button
            key={pageNumber}
            type="button"
            aria-label={`Page ${pageNumber}`}
            aria-current={isCurrent ? 'page' : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`${buttonClass} ${
              isCurrent
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {pageNumber}
          </button>
        );
      })}

      <button
        type="button"
        className={`${buttonClass} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next
      </button>
    </nav>
  );
}

export default Pagination;
