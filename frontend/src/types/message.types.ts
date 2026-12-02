export type Channel = 'email' | 'sms';

export interface SendMessageRequest {
  recipientIds: string[];
  channel: Channel;
  message: string;
}

/** Result for one recipient (Step 201). 'skipped' = opted out of this channel (Phase 28). */
export interface RecipientSendResult {
  recipientId: string;
  status: 'sent' | 'failed' | 'skipped';
  messageId?: string;
  error?: string;
}
