interface SpinnerProps {
  /** When given, the spinner is announced to screen readers. Otherwise it is decorative. */
  label?: string;
  className?: string;
}

/** Small loading spinner (Step 29). */
function Spinner({ label, className = 'h-4 w-4' }: SpinnerProps) {
  const svg = (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path fill="currentColor" className="opacity-75" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );

  if (!label) {
    return svg;
  }

  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-600">
      {svg}
      <span>{label}</span>
    </span>
  );
}

export default Spinner;
