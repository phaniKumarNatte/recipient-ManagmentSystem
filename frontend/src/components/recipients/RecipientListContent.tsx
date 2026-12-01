import type { ReactNode } from 'react';
import Table, { type Column } from '../ui/Table';
import Spinner from '../ui/Spinner';
import Alert from '../ui/Alert';
import EmptyState from '../ui/EmptyState';
import Button from '../ui/Button';
import type { Recipient } from '../../types/recipient.types';

interface RecipientListContentProps {
  recipients: Recipient[];
  columns: Column<Recipient>[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

/** Chooses which of the four UI states to show: loading, error, empty or the table (Step 116). */
function RecipientListContent({
  recipients,
  columns,
  isLoading,
  error,
  onRetry,
  emptyTitle = 'No recipients yet',
  emptyDescription = 'Create your first recipient to get started.',
  emptyAction,
}: RecipientListContentProps) {
  if (isLoading && recipients.length === 0) {
    return (
      <div className="flex justify-center py-12">
        <Spinner label="Loading recipients…" className="h-5 w-5" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <Alert variant="error">{error}</Alert>
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    );
  }

  if (recipients.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <Table
      caption="Recipients"
      columns={columns}
      rows={recipients}
      getRowKey={(recipient) => recipient.id}
    />
  );
}

export default RecipientListContent;
