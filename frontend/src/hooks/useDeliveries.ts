import { useCallback, useEffect, useState } from 'react';
import { listDeliveries } from '../api/deliveries.api';
import { getErrorMessage, isCanceledError } from '../api/errors';
import type { DeliveryListQuery, DeliveryLog } from '../types/delivery.types';

export interface UseDeliveriesResult {
  items: DeliveryLog[];
  total: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

/** Loads one page of delivery logs (Steps 206–207). Same pattern as useRecipients. */
export function useDeliveries({ page, limit, channel, status, recipientId }: DeliveryListQuery): UseDeliveriesResult {
  const [items, setItems] = useState<DeliveryLog[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    listDeliveries({ page, limit, channel, status, recipientId }, controller.signal)
      .then((result) => {
        setItems(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (isCanceledError(err)) return;
        setError(getErrorMessage(err));
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [page, limit, channel, status, recipientId, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { items, total, totalPages, isLoading, error, reload };
}
