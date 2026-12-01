import { useCallback, useState } from 'react';
import { deleteRecipient } from '../api/recipients.api';
import { getErrorMessage } from '../api/errors';
import { useToast } from '../context/ToastContext';
import type { Recipient } from '../types/recipient.types';

export interface UseDeleteRecipientResult {
  /** The recipient waiting for confirmation, or null when the dialog is closed. */
  pending: Recipient | null;
  isDeleting: boolean;
  requestDelete: (recipient: Recipient) => void;
  cancel: () => void;
  confirm: () => Promise<void>;
}

/**
 * The "ask, then delete" flow shared by the list and the details page (Step 154).
 * `onDeleted` lets each page decide what happens next (reload the list, or navigate away).
 */
export function useDeleteRecipient(onDeleted: (recipient: Recipient) => void): UseDeleteRecipientResult {
  const { showToast } = useToast();
  const [pending, setPending] = useState<Recipient | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const cancel = useCallback(() => setPending(null), []);

  const confirm = useCallback(async () => {
    if (!pending) return;
    setIsDeleting(true);
    try {
      await deleteRecipient(pending.id);
      showToast(`Recipient ${pending.name} was deleted.`);
      setPending(null);
      onDeleted(pending);
    } catch (error: unknown) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setIsDeleting(false);
    }
  }, [pending, showToast, onDeleted]);

  return { pending, isDeleting, requestDelete: setPending, cancel, confirm };
}
