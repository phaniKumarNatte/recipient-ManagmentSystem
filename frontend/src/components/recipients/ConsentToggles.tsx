import { useEffect, useState } from 'react';
import { getConsents, setConsent } from '../../api/consents.api';
import { getErrorMessage } from '../../api/errors';
import { useToast } from '../../context/ToastContext';
import Spinner from '../ui/Spinner';
import Alert from '../ui/Alert';
import type { ConsentMap } from '../../types/consent.types';
import type { Channel } from '../../types/message.types';

const CHANNEL_LABELS: Record<Channel, string> = { email: 'Email', sms: 'SMS' };

interface ConsentTogglesProps {
  recipientId: string;
  /** ISP (Step 212): a simple boolean — this component knows nothing about roles. */
  canEdit: boolean;
}

/**
 * Per-channel opt-in switches (Step 218).
 * OPTIMISTIC update: the switch flips immediately; if the server call fails we roll back
 * to the previous value and show an error toast.
 */
function ConsentToggles({ recipientId, canEdit }: ConsentTogglesProps) {
  const { showToast } = useToast();
  const [consents, setConsents] = useState<ConsentMap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Channel | null>(null);

  useEffect(() => {
    let ignore = false;
    getConsents(recipientId)
      .then((result) => {
        if (!ignore) setConsents(result);
      })
      .catch((error: unknown) => {
        if (!ignore) setLoadError(getErrorMessage(error));
      });
    return () => {
      ignore = true;
    };
  }, [recipientId]);

  async function toggle(channel: Channel) {
    if (!consents) return;
    const previous = consents;
    const optedIn = !previous[channel];

    setConsents({ ...previous, [channel]: optedIn }); // 1. optimistic: update the UI now
    setSaving(channel);
    try {
      setConsents(await setConsent(recipientId, channel, optedIn)); // 2. trust the server's answer
      showToast(`${CHANNEL_LABELS[channel]} ${optedIn ? 'enabled' : 'disabled'} for this recipient.`);
    } catch (error: unknown) {
      setConsents(previous); // 3. rollback on failure
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSaving(null);
    }
  }

  return (
    <section aria-labelledby="consent-heading" className="mt-8">
      <h2 id="consent-heading" className="text-lg font-semibold">
        Consent
      </h2>
      <p className="text-sm text-slate-600">Messages are only sent on channels the recipient is opted in to.</p>

      <div className="mt-3">
        {loadError ? (
          <Alert variant="error">{loadError}</Alert>
        ) : !consents ? (
          <Spinner label="Loading consent…" />
        ) : (
          <ul className="flex flex-wrap gap-6">
            {(Object.keys(CHANNEL_LABELS) as Channel[]).map((channel) => (
              <li key={channel}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={consents[channel]}
                    onChange={() => void toggle(channel)}
                    disabled={!canEdit || saving !== null}
                    className="h-4 w-4"
                  />
                  {CHANNEL_LABELS[channel]} — {consents[channel] ? 'opted in' : 'opted out'}
                </label>
              </li>
            ))}
          </ul>
        )}
        {!canEdit ? <p className="mt-2 text-xs text-slate-500">Only administrators can change consent.</p> : null}
      </div>
    </section>
  );
}

export default ConsentToggles;
