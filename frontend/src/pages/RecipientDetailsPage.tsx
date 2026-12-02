import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useRecipient } from '../hooks/useRecipient';
import Spinner from '../components/ui/Spinner';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useDeleteRecipient } from '../hooks/useDeleteRecipient';
import DeliveryHistory from '../components/recipients/DeliveryHistory';
import RecipientActions from '../components/recipients/RecipientActions';
import ConsentToggles from '../components/recipients/ConsentToggles';
import { usePermissions } from '../hooks/usePermissions';

const backLinkClass = 'text-sm font-medium text-indigo-700 hover:underline';

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-3 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900 sm:col-span-2 sm:mt-0">{children}</dd>
    </div>
  );
}

/** Recipient details page (Steps 144–145). */
function RecipientDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { recipient, isLoading, notFound, error, reload } = useRecipient(id);
  const navigate = useNavigate();
  const deletion = useDeleteRecipient(() => navigate('/recipients'));
  const { can } = usePermissions();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner label="Loading recipient…" className="h-5 w-5" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Recipient not found"
        description="It may have been deleted, or the link is wrong."
        action={
          <Link to="/recipients" className={backLinkClass}>
            Back to recipients
          </Link>
        }
      />
    );
  }

  if (error || !recipient) {
    return (
      <div className="space-y-3">
        <Alert variant="error">{error ?? 'Something went wrong'}</Alert>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link to="/recipients" className={backLinkClass}>
        ← Back to recipients
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{recipient.name}</h1>
          <p className="mt-1 text-sm text-slate-600">{recipient.email}</p>
        </div>
        <RecipientActions
          recipientId={recipient.id}
          canEdit={can('recipient:edit')}
          canDelete={can('recipient:delete')}
          onDelete={() => deletion.requestDelete(recipient)}
        />
      </div>

      <dl className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-6 shadow-sm">
        <DetailRow label="Email">{recipient.email}</DetailRow>
        <DetailRow label="Phone">{recipient.phone ?? '—'}</DetailRow>
        <DetailRow label="Tags">
          {recipient.tags.length > 0 ? (
            <span className="flex flex-wrap gap-1">
              {recipient.tags.map((tag) => (
                <Badge key={tag} variant="info">
                  {tag}
                </Badge>
              ))}
            </span>
          ) : (
            '—'
          )}
        </DetailRow>
        <DetailRow label="Created">{new Date(recipient.createdAt).toLocaleString()}</DetailRow>
        <DetailRow label="Last updated">{new Date(recipient.updatedAt).toLocaleString()}</DetailRow>
      </dl>

      <ConsentToggles recipientId={recipient.id} canEdit={can('recipient:edit')} />
      <DeliveryHistory recipientId={recipient.id} />

      <ConfirmDialog
        isOpen={deletion.pending !== null}
        title="Delete recipient?"
        message={`${recipient.name} will be removed from your lists. Their delivery history is kept.`}
        isConfirming={deletion.isDeleting}
        onConfirm={() => void deletion.confirm()}
        onCancel={deletion.cancel}
      />
    </div>
  );
}

export default RecipientDetailsPage;
