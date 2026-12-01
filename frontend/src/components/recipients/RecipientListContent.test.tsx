import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RecipientListContent from './RecipientListContent';
import { recipientColumns } from './recipientColumns';
import { mockRecipients } from '../../mocks/recipients.mock';

function renderContent(props: Partial<Parameters<typeof RecipientListContent>[0]> = {}) {
  render(
    <MemoryRouter>
      <RecipientListContent
        recipients={mockRecipients}
        columns={recipientColumns}
        isLoading={false}
        error={null}
        {...props}
      />
    </MemoryRouter>,
  );
}

describe('RecipientListContent', () => {
  it('renders one table row per recipient plus the header row', () => {
    renderContent();
    expect(screen.getAllByRole('row')).toHaveLength(mockRecipients.length + 1);
    expect(screen.getByRole('columnheader', { name: 'Email' })).toBeInTheDocument();
  });

  it('links each name to the details page and shows tags as badges', () => {
    renderContent();
    expect(screen.getByRole('link', { name: 'Ana Ruiz' })).toHaveAttribute('href', '/recipients/r1');
    expect(screen.getAllByText('vip').length).toBeGreaterThan(0);
  });

  it('shows a spinner while loading', () => {
    renderContent({ recipients: [], isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Loading recipients…');
  });

  it('shows the empty state when there are no recipients', () => {
    renderContent({ recipients: [] });
    expect(screen.getByRole('heading', { name: 'No recipients yet' })).toBeInTheDocument();
  });

  it('shows the error and a retry button', async () => {
    const onRetry = vi.fn();
    renderContent({ recipients: [], error: 'Cannot reach the server.', onRetry });
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
