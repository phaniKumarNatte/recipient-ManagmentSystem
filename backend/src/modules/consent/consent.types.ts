import type { Channel } from '../../shared/types/channel';

/**
 * Consent per channel (Step 215). OPT-OUT model:
 * no record = opted in; a record with optedIn: false = unsubscribed from that channel.
 */
export type ConsentMap = Record<Channel, boolean>;

export interface ConsentRecord {
  recipientId: string;
  channel: Channel;
  optedIn: boolean;
}
