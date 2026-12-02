import type { RecipientService } from '../recipient';
import type { Channel } from '../../shared/types/channel';
import type { MessageSender } from './senders/sender.interface';
import type { RecipientSendResult } from './channel.types';

/**
 * Sends a message to many recipients through ONE channel (Step 198).
 * SOLID (OCP): it picks the sender from the registry and never mentions "email" or "sms".
 * SOLID (LSP): it can trust every sender to resolve (never throw) for bad recipient data.
 */
export class ChannelService {
  constructor(
    private readonly senders: Record<Channel, MessageSender>,
    private readonly recipients: RecipientService,
  ) {}

  async sendToRecipients(recipientIds: string[], channel: Channel, message: string): Promise<RecipientSendResult[]> {
    const sender = this.senders[channel];
    const found = await this.recipients.findManyByIds(recipientIds);
    const byId = new Map(found.map((recipient) => [recipient.id, recipient]));

    const results: RecipientSendResult[] = [];
    // One at a time keeps the example simple (and is kind to real providers' rate limits).
    for (const recipientId of recipientIds) {
      const recipient = byId.get(recipientId);
      if (!recipient) {
        results.push({ recipientId, status: 'failed', error: 'Recipient not found' });
        continue;
      }

      const result = await sender.send(recipient, message);
      results.push(
        result.status === 'sent'
          ? { recipientId, status: 'sent', messageId: result.messageId }
          : { recipientId, status: 'failed', error: result.error },
      );
    }
    return results;
  }
}
