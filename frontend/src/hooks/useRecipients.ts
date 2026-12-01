import { useCallback, useEffect, useState } from 'react';
import { listRecipients } from '../api/recipients.api';
import { getErrorMessage } from '../api/errors';
import type { Recipient } from '../types/recipient.types';

export interface UseRecipientsResult {
  items: Recipient[];
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads the recipient list (Step 120).
 * The `ignore` flag stops a slow, outdated response from overwriting newer state
 * (e.g. after the component unmounts).
 */
export function useRecipients(): UseRecipientsResult {
  const [items, setItems] = useState<Recipient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    setIsLoading(true);
    setError(null);

    listRecipients()
      .then((recipients) => {
        if (!ignore) setItems(recipients);
      })
      .catch((err: unknown) => {
        if (!ignore) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { items, isLoading, error, reload };
}
