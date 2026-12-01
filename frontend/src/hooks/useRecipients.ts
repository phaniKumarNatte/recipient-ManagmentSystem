import { useCallback, useEffect, useState } from 'react';
import { listRecipients } from '../api/recipients.api';
import { getErrorMessage, isCanceledError } from '../api/errors';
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
 * Loads one page of recipients for the given query (Steps 120, 128, 135–136, 141).
 *
 * Race conditions: if the user types "an" then "ana", the "an" response might arrive LAST
 * and overwrite the correct "ana" results. The cleanup aborts the previous request, so only
 * the newest query can ever update the state.
 */
export function useRecipients({
  page,
  limit,
  search,
  tag,
  createdFrom,
  createdTo,
}: RecipientListQuery): UseRecipientsResult {
  const [items, setItems] = useState<Recipient[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    listRecipients({ page, limit, search, tag, createdFrom, createdTo }, controller.signal)
      .then((result) => {
        setItems(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (isCanceledError(err)) return; // a newer request replaced this one
        setError(getErrorMessage(err));
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [page, limit, search, tag, createdFrom, createdTo, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { items, total, totalPages, isLoading, error, reload };
}
