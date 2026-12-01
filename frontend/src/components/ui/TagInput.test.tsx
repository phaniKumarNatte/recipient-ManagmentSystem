import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TagInput from './TagInput';

function ControlledTagInput({ maxTags }: { maxTags?: number }) {
  const [tags, setTags] = useState<string[]>([]);
  return (
    <>
      <label htmlFor="tags">Tags</label>
      <TagInput
        id="tags"
        aria-invalid={undefined}
        aria-describedby={undefined}
        value={tags}
        onChange={setTags}
        maxTags={maxTags}
      />
      <output data-testid="tags">{tags.join(',')}</output>
    </>
  );
}

describe('TagInput', () => {
  it('adds a tag on Enter, trimmed and lowercased', async () => {
    render(<ControlledTagInput />);
    await userEvent.type(screen.getByLabelText('Tags'), '  VIP {Enter}');
    expect(screen.getByTestId('tags')).toHaveTextContent('vip');
  });

  it('adds a tag on comma and ignores duplicates', async () => {
    render(<ControlledTagInput />);
    await userEvent.type(screen.getByLabelText('Tags'), 'vip,vip,newsletter,');
    expect(screen.getByTestId('tags')).toHaveTextContent('vip,newsletter');
  });

  it('removes a tag with its remove button', async () => {
    render(<ControlledTagInput />);
    await userEvent.type(screen.getByLabelText('Tags'), 'vip{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Remove tag vip' }));
    expect(screen.getByTestId('tags')).toHaveTextContent('');
  });

  it('stops accepting tags at the maximum', async () => {
    render(<ControlledTagInput maxTags={2} />);
    await userEvent.type(screen.getByLabelText('Tags'), 'a{Enter}b{Enter}');
    expect(screen.getByLabelText('Tags')).toBeDisabled();
  });
});
