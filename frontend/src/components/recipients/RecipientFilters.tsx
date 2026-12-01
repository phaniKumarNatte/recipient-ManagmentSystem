import Button from '../ui/Button';
import type { RecipientFilterValues } from '../../types/recipient.types';

interface RecipientFiltersProps {
  values: RecipientFilterValues;
  tagOptions: string[];
  onChange: (changes: Partial<RecipientFilterValues>) => void;
  onClear: () => void;
  canClear: boolean;
}

const controlClass =
  'block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

/** Tag and date-range filters (Step 138). Fully controlled: the page owns the values (in the URL). */
function RecipientFilters({ values, tagOptions, onChange, onClear, canClear }: RecipientFiltersProps) {
  const dateRangeInvalid =
    values.createdFrom !== '' && values.createdTo !== '' && values.createdFrom > values.createdTo;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-40">
        <label htmlFor="filter-tag" className="block text-xs font-medium text-slate-600">
          Tag
        </label>
        <select
          id="filter-tag"
          value={values.tag}
          onChange={(event) => onChange({ tag: event.target.value })}
          className={controlClass}
        >
          <option value="">All tags</option>
          {tagOptions.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-from" className="block text-xs font-medium text-slate-600">
          Created from
        </label>
        <input
          id="filter-from"
          type="date"
          value={values.createdFrom}
          max={values.createdTo || undefined}
          onChange={(event) => onChange({ createdFrom: event.target.value })}
          className={controlClass}
        />
      </div>

      <div>
        <label htmlFor="filter-to" className="block text-xs font-medium text-slate-600">
          Created to
        </label>
        <input
          id="filter-to"
          type="date"
          value={values.createdTo}
          min={values.createdFrom || undefined}
          onChange={(event) => onChange({ createdTo: event.target.value })}
          className={controlClass}
        />
      </div>

      <Button variant="ghost" onClick={onClear} disabled={!canClear}>
        Clear filters
      </Button>

      {dateRangeInvalid ? (
        <p role="alert" className="w-full text-sm text-red-600">
          &quot;Created from&quot; must be on or before &quot;Created to&quot;.
        </p>
      ) : null}
    </div>
  );
}

export default RecipientFilters;
