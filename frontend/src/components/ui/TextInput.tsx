import type { ComponentProps, ReactNode } from 'react';

export interface TextInputProps extends ComponentProps<'input'> {
  /** Required so the <label> can point at the input (htmlFor). */
  id: string;
  label: string;
  /** Error message shown under the field. */
  error?: string;
  /** Optional element shown inside the right edge of the input (e.g. a show/hide button). */
  endAdornment?: ReactNode;
}

/**
 * Reusable labelled text input (Step 19).
 * It forwards every native <input> prop (including `ref`, which is a normal prop in React 19),
 * so it works with React Hook Form's `register()`.
 */
function TextInput({ id, label, error, endAdornment, className = '', ...inputProps }: TextInputProps) {
  const errorId = `${id}-error`;
  const stateClasses = error
    ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200';

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 ${stateClasses} ${endAdornment ? 'pr-20' : ''} ${className}`}
          {...inputProps}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">{endAdornment}</div>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default TextInput;
