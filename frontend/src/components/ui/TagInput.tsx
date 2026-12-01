import { useState, type KeyboardEvent } from 'react';
import type { FieldControlProps } from './FormField';

interface TagInputProps extends FieldControlProps {
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur?: () => void;
  maxTags?: number;
  placeholder?: string;
}

/**
 * Controlled tag editor (Step 96): type a tag and press Enter or comma to add it.
 * Tags are trimmed, lowercased and de-duplicated.
 */
function TagInput({
  value,
  onChange,
  onBlur,
  maxTags = 10,
  placeholder = 'Type a tag and press Enter',
  ...controlProps
}: TagInputProps) {
  const [draft, setDraft] = useState('');
  const isFull = value.length >= maxTags;

  function addTag(raw: string) {
    const tag = raw.trim().toLowerCase();
    if (!tag || value.includes(tag) || isFull) return;
    onChange([...value, tag]);
  }

  function removeTag(tag: string) {
    onChange(value.filter((existing) => existing !== tag));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault(); // Enter must not submit the whole form
      addTag(draft);
      setDraft('');
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      removeTag(value[value.length - 1] ?? '');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-300 px-2 py-2 shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200">
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove tag ${tag}`}
            onClick={() => removeTag(tag)}
            className="rounded-full px-1 hover:bg-indigo-100"
          >
            ×
          </button>
        </span>
      ))}
      <input
        {...controlProps}
        value={draft}
        disabled={isFull}
        placeholder={isFull ? `Maximum ${maxTags} tags` : placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          addTag(draft);
          setDraft('');
          onBlur?.();
        }}
        className="min-w-[8rem] flex-1 border-0 p-1 text-sm outline-none disabled:bg-transparent"
      />
    </div>
  );
}

export default TagInput;
