import { useState, type FormEvent } from 'react';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import Badge, { type BadgeVariant } from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import SearchInput from '../components/recipients/SearchInput';
import { useRecipients } from '../hooks/useRecipients';
import { useDebounce } from '../hooks/useDebounce';
import { sendMessage } from '../api/messages.api';
import { getErrorMessage } from '../api/errors';
import type { Recipient } from '../types/recipient.types';
import type { Channel, RecipientSendResult } from '../types/message.types';

const MAX_MESSAGE_LENGTH = 1000;
const SMS_SEGMENT_LENGTH = 160;
const PICKER_PAGE_SIZE = 50;

const STATUS_BADGE: Record<RecipientSendResult['status'], BadgeVariant> = {
  sent: 'success',
  failed: 'danger',
  skipped: 'warning',
};

/** Send a mock email or SMS to selected recipients (Steps 200–201). */
function SendMessagePage() {
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 400);
  const { items, isLoading, error } = useRecipients({ page: 1, limit: PICKER_PAGE_SIZE, search });

  // A Map keeps the selected Recipient objects (for names in the results) even after a new search.
  const [selected, setSelected] = useState<Map<string, Recipient>>(new Map());
  const [channel, setChannel] = useState<Channel>('email');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [results, setResults] = useState<RecipientSendResult[] | null>(null);
  const [resultNames, setResultNames] = useState<Map<string, string>>(new Map());

  function toggle(recipient: Recipient) {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(recipient.id)) next.delete(recipient.id);
      else next.set(recipient.id, recipient);
      return next;
    });
  }

  const allVisibleSelected = items.length > 0 && items.every((recipient) => selected.has(recipient.id));

  function toggleAllVisible() {
    setSelected((current) => {
      const next = new Map(current);
      for (const recipient of items) {
        if (allVisibleSelected) next.delete(recipient.id);
        else next.set(recipient.id, recipient);
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setSendError(null);
    try {
      const response = await sendMessage({ recipientIds: [...selected.keys()], channel, message });
      setResultNames(new Map([...selected.values()].map((recipient) => [recipient.id, recipient.name])));
      setResults(response);
      setSelected(new Map());
      setMessage('');
    } catch (err: unknown) {
      setSendError(getErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  }

  const trimmedLength = message.trim().length;
  const segments = Math.max(1, Math.ceil(message.length / SMS_SEGMENT_LENGTH));
  const canSend = selected.size > 0 && trimmedLength > 0 && message.length <= MAX_MESSAGE_LENGTH;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Send message</h1>
      <p className="mt-1 text-sm text-slate-600">
        Messages are sent through mock providers: nothing leaves your computer.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 1. Recipients */}
        <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-semibold">1. Recipients ({selected.size} selected)</legend>
          <SearchInput value={searchText} onChange={setSearchText} />
          <label className="mt-3 flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} disabled={items.length === 0} />
            Select all shown
          </label>
          <div className="mt-2 max-h-80 overflow-y-auto rounded-md border border-slate-100">
            {isLoading && items.length === 0 ? (
              <div className="p-4">
                <Spinner label="Loading recipients…" />
              </div>
            ) : error ? (
              <div className="p-3">
                <Alert variant="error">{error}</Alert>
              </div>
            ) : items.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">No recipients found.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((recipient) => (
                  <li key={recipient.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={selected.has(recipient.id)}
                        onChange={() => toggle(recipient)}
                      />
                      <span className="min-w-0">
                        <span className="block font-medium">{recipient.name}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {recipient.email}
                          {recipient.phone ? ` · ${recipient.phone}` : ' · no phone'}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </fieldset>

        {/* 2. Channel and message */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <fieldset>
            <legend className="text-sm font-semibold">2. Channel</legend>
            <div className="mt-2 flex gap-4 text-sm">
              {(['email', 'sms'] as const).map((option) => (
                <label key={option} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="channel"
                    value={option}
                    checked={channel === option}
                    onChange={() => setChannel(option)}
                  />
                  {option === 'email' ? 'Email' : 'SMS'}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="message" className="text-sm font-semibold">
              3. Message
            </label>
            <textarea
              id="message"
              rows={6}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              aria-describedby="message-counter"
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <p
              id="message-counter"
              className={`mt-1 text-xs ${message.length > MAX_MESSAGE_LENGTH ? 'text-red-600' : 'text-slate-500'}`}
            >
              {message.length} / {MAX_MESSAGE_LENGTH} characters
              {channel === 'sms' ? ` · ${segments} SMS segment${segments > 1 ? 's' : ''}` : ''}
            </p>
          </div>

          {sendError ? <Alert variant="error">{sendError}</Alert> : null}

          <Button type="submit" fullWidth disabled={!canSend} isLoading={isSending} loadingText="Sending…">
            Send to {selected.size} recipient{selected.size === 1 ? '' : 's'}
          </Button>
        </div>
      </form>

      {results ? (
        <section aria-label="Send results" className="mt-6">
          <h2 className="text-lg font-semibold">Results</h2>
          <p className="text-sm text-slate-600">
            {results.filter((result) => result.status === 'sent').length} sent,{' '}
            {results.filter((result) => result.status === 'failed').length} failed,{' '}
            {results.filter((result) => result.status === 'skipped').length} skipped.
          </p>
          <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
            {results.map((result) => (
              <li key={result.recipientId} className="flex items-center justify-between gap-3 px-4 py-2">
                <span>{resultNames.get(result.recipientId) ?? result.recipientId}</span>
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  {result.error ?? result.messageId}
                  <Badge variant={STATUS_BADGE[result.status]}>{result.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default SendMessagePage;
