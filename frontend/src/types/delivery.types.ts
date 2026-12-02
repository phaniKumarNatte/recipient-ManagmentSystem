import type { Channel } from './message.types';

export type DeliveryStatus = 'sent' | 'failed' | 'skipped';

/** One send attempt (Step 206). */
export interface DeliveryLog {
  id: string;
  recipientId: string;
  recipientName: string;
  channel: Channel;
  message: string;
  status: DeliveryStatus;
  messageId?: string;
  error?: string;
  createdAt: string;
}

export interface DeliveryListQuery {
  page: number;
  limit: number;
  channel?: Channel | '';
  status?: DeliveryStatus | '';
  recipientId?: string;
}
