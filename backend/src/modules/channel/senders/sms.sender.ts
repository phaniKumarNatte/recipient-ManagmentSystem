import { randomUUID } from 'node:crypto';
import { logger } from '../../../shared/utils/logger';
import type { Recipient } from '../../recipient';
import type { MessageSender, SendResult } from './sender.interface';

/** One SMS segment holds 160 plain characters; longer texts are split into several. */
export const SMS_SEGMENT_LENGTH = 160;

/**
 * MOCK SMS sender (Step 197). Like every MessageSender it NEVER throws for bad recipient
 * data: a recipient without a phone number is a `failed` result, not an exception (LSP).
 */
export class SmsSender implements MessageSender {
  readonly channel = 'sms' as const;

  async send(to: Recipient, message: string): Promise<SendResult> {
    if (!to.phone) {
      return { status: 'failed', error: 'Recipient has no phone number' };
    }
    const segments = Math.ceil(message.length / SMS_SEGMENT_LENGTH);
    const messageId = `sms_${randomUUID()}`;
    logger.info('[MOCK SMS] sent', { to: to.phone, messageId, segments });
    return { status: 'sent', messageId };
  }
}
