import { Link } from 'react-router-dom';
import Badge, { type BadgeVariant } from '../ui/Badge';
import type { Column } from '../ui/Table';
import type { DeliveryLog, DeliveryStatus } from '../../types/delivery.types';

export const STATUS_BADGE: Record<DeliveryStatus, BadgeVariant> = {
  sent: 'success',
  failed: 'danger',
  skipped: 'warning',
};

const dateColumn: Column<DeliveryLog> = {
  key: 'createdAt',
  header: 'Date',
  className: 'whitespace-nowrap',
  render: (log) => new Date(log.createdAt).toLocaleString(),
};

const recipientColumn: Column<DeliveryLog> = {
  key: 'recipient',
  header: 'Recipient',
  render: (log) => (
    <Link to={`/recipients/${log.recipientId}`} className="font-medium text-indigo-700 hover:underline">
      {log.recipientName}
    </Link>
  ),
};

const channelColumn: Column<DeliveryLog> = {
  key: 'channel',
  header: 'Channel',
  render: (log) => (log.channel === 'email' ? 'Email' : 'SMS'),
};

const statusColumn: Column<DeliveryLog> = {
  key: 'status',
  header: 'Status',
  render: (log) => <Badge variant={STATUS_BADGE[log.status]}>{log.status}</Badge>,
};

const messageColumn: Column<DeliveryLog> = {
  key: 'message',
  header: 'Message',
  className: 'max-w-xs',
  render: (log) => (
    <span className="block truncate" title={log.message}>
      {log.message}
    </span>
  ),
};

const detailsColumn: Column<DeliveryLog> = {
  key: 'details',
  header: 'Details',
  render: (log) => <span className="text-xs text-slate-500">{log.error ?? log.messageId ?? '—'}</span>,
};

/** All columns, for the Delivery Logs page (Step 206). */
export const deliveryColumns: Column<DeliveryLog>[] = [
  dateColumn,
  recipientColumn,
  channelColumn,
  statusColumn,
  messageColumn,
  detailsColumn,
];

/** On a recipient's own page the recipient column is redundant (Step 207). */
export const recipientHistoryColumns: Column<DeliveryLog>[] = [
  dateColumn,
  channelColumn,
  statusColumn,
  messageColumn,
  detailsColumn,
];
