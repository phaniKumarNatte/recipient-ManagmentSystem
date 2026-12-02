/** The result for ONE recipient of a send request, as returned by the API (Step 199). */
export interface RecipientSendResult {
  recipientId: string;
  /** 'skipped' is added in Step 219 when the recipient has opted out of the channel. */
  status: 'sent' | 'failed' | 'skipped';
  messageId?: string;
  error?: string;
}

export interface SendMessageResponse {
  results: RecipientSendResult[];
}
