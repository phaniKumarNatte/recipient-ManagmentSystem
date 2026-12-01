import type { ReactNode } from 'react';

/** The accessibility props FormField hands to whatever control it wraps. */
export interface FieldControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Render function: receives the props the control must spread to stay accessible. */
  children: (controlProps: FieldControlProps) => ReactNode;
}

/**
 * Label + control + hint + error, in one place (Step 100).
 * SOLID (OCP): FormField is closed for modification but open for extension —
 * any new control (TagInput, textarea, select…) plugs in through `children`
 * without editing this file.
 */
function FormField({ id, label, error, hint, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint ? (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default FormField;
