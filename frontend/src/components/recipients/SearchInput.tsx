interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

/** Controlled search box (Step 129). It only reports keystrokes — debouncing happens outside. */
function SearchInput({
  value,
  onChange,
  placeholder = 'Search by name or email…',
  label = 'Search recipients',
}: SearchInputProps) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <label htmlFor="recipient-search" className="sr-only">
        {label}
      </label>
      <input
        id="recipient-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />
    </div>
  );
}

export default SearchInput;
