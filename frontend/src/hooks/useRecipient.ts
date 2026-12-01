import { useCallback, useEffect, useState } from 'react';
import { getRecipient } from '../api/recipients.api';
import { getErrorMessage, getErrorStatus, isCanceledError } from '../api/errors';
import type { Recipient } from '../types/recipient.types';

export interface UseRecipientResult {
  recipient: Recipient | null;
  isLoading: boolean;
  /** True for 404 (missing or deleted) and 400 (malformed id): show a "not found" screen. */
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

/** Loads one recipient by id (Step 144). */
export function useRecipient(id: string | undefined): UseRecipientResult {
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setNotFound(false);
    setError(null);

    getRecipient(id, controller.signal)
      .then((result) => {
        setRecipient(result);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (isCanceledError(err)) return;
        const status = getErrorStatus(err);
        if (status === 404 || status === 400) setNotFound(true);
        else setError(getErrorMessage(err));
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [id, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { recipient, isLoading, notFound, error, reload };
}
