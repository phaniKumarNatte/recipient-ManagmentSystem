import { useCallback, useEffect, useState } from 'react';
import { listRecipients } from '../api/recipients.api';
import { getErrorMessage } from '../api/errors';
import type { Recipient, RecipientListQuery } from '../types/recipient.types';

export interface UseRecipientsResult {
  items: Recipient[];
  total: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads one page of recipients for the given query (Steps 120, 128).
 * The `ignore` flag stops a slow, outdated response from overwriting newer state.
 */
export function useRecipients({ page, limit }: RecipientListQuery): UseRecipientsResult {
  const [items, setItems] = useState<Recipient[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    setIsLoading(true);
    setError(null);

    listRecipients({ page, limit })
      .then((result) => {
        if (ignore) return;
        setItems(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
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
  }, [page, limit, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { items, total, totalPages, isLoading, error, reload };
}
