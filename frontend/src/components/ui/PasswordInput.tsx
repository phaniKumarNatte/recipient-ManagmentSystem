import { useState } from 'react';
import TextInput, { type TextInputProps } from './TextInput';

type PasswordInputProps = Omit<TextInputProps, 'type' | 'endAdornment'>;

/** Password field with a show/hide toggle (Step 21). */
function PasswordInput(props: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextInput
      {...props}
      type={isVisible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          aria-label="Show password"
          aria-pressed={isVisible}
          aria-controls={props.id}
          onClick={() => setIsVisible((visible) => !visible)}
          className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="mr-1 inline h-4 w-4 fill-current">
            <path d="M10 4C5 4 1.7 7.6 1 10c.7 2.4 4 6 9 6s8.3-3.6 9-6c-.7-2.4-4-6-9-6zm0 10a4 4 0 110-8 4 4 0 010 8zm0-2a2 2 0 100-4 2 2 0 000 4z" />
          </svg>
          {isVisible ? 'Hide' : 'Show'}
        </button>
      }
    />
  );
}

export default PasswordInput;
