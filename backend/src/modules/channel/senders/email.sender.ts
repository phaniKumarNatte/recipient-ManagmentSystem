import { randomUUID } from 'node:crypto';
import { logger } from '../../../shared/utils/logger';
import type { Recipient } from '../../recipient';
import type { MessageSender, SendResult } from './sender.interface';

/**
 * MOCK email sender (Step 196): no real provider — it logs the email and returns a fake id.
 * Replacing it with a real provider (SendGrid, SES…) later only means writing another
 * class that implements MessageSender.
 */
export class EmailSender implements MessageSender {
  readonly channel = 'email' as const;

  async send(to: Recipient, message: string): Promise<SendResult> {
    if (!to.email) {
      return { status: 'failed', error: 'Recipient has no email address' };
    }
    const messageId = `email_${randomUUID()}`;
    logger.info('[MOCK EMAIL] sent', { to: to.email, messageId, preview: message.slice(0, 60) });
    return { status: 'sent', messageId };
  }
}
