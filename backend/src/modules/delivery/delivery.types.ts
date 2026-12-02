import type { Channel } from '../../shared/types/channel';

export const DELIVERY_STATUSES = ['sent', 'failed', 'skipped'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

/** One send attempt, as the rest of the app sees it (Step 203). */
export interface DeliveryLog {
  id: string;
  recipientId: string;
  /** Snapshot of the name at send time: still readable if the recipient is deleted later. */
  recipientName: string;
  channel: Channel;
  message: string;
  status: DeliveryStatus;
  messageId?: string;
  error?: string;
  createdAt: Date;
}

export type NewDeliveryLog = Omit<DeliveryLog, 'id' | 'createdAt'>;

export interface DeliveryListFilter {
  channel?: Channel;
  status?: DeliveryStatus;
  recipientId?: string;
}

export interface DeliveryPageResult {
  items: DeliveryLog[];
  total: number;
}
