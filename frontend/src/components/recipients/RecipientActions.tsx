import { Link } from 'react-router-dom';
import Button from '../ui/Button';

interface RecipientActionsProps {
  recipientId: string;
  canEdit: boolean;
  canDelete: boolean;
  onDelete: () => void;
}

/**
 * Edit/Delete buttons for one recipient (Step 212).
 * SOLID (ISP): it receives two booleans, not the whole user. It doesn't know about roles at all,
 * so it is trivial to test and reuse (e.g. a future "manager" role needs no change here).
 */
function RecipientActions({ recipientId, canEdit, canDelete, onDelete }: RecipientActionsProps) {
  if (!canEdit && !canDelete) return null;

  return (
    <div className="flex gap-2">
      {canEdit ? (
        <Link
          to={`/recipients/${recipientId}/edit`}
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Edit
        </Link>
      ) : null}
      {canDelete ? (
        <Button variant="danger" onClick={onDelete}>
          Delete
        </Button>
      ) : null}
    </div>
  );
}

export default RecipientActions;
