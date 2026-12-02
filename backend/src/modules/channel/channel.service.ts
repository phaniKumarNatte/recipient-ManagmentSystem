import type { IRecipientService } from '../recipient';
import type { DeliveryService } from '../delivery';
import type { Channel } from '../../shared/types/channel';
import type { MessageSender } from './senders/sender.interface';
import type { RecipientSendResult } from './channel.types';

/**
 * Sends a message to many recipients through ONE channel (Step 198).
 * SOLID (OCP): it picks the sender from the registry and never mentions "email" or "sms".
 * SOLID (LSP): it can trust every sender to resolve (never throw) for bad recipient data.
 * Every attempt that reaches a sender is saved as a delivery log (Step 204).
 * Recipients who opted out of the channel are skipped and logged as 'skipped' (Step 219).
 *
 * step6a — ISP violation on purpose: it depends on the WHOLE IRecipientService (11 methods)
 * but only uses findManyByIds() and isOptedIn().
 */
export class ChannelService {
  constructor(
    private readonly senders: Record<Channel, MessageSender>,
    private readonly recipients: IRecipientService,
    private readonly deliveries: DeliveryService,
  ) {}

  async sendToRecipients(recipientIds: string[], channel: Channel, message: string): Promise<RecipientSendResult[]> {
    const sender = this.senders[channel];
    const found = await this.recipients.findManyByIds(recipientIds);
    const byId = new Map(found.map((recipient) => [recipient.id, recipient]));

    const results: RecipientSendResult[] = [];
    for (const recipientId of recipientIds) {
      const recipient = byId.get(recipientId);
      if (!recipient) {
        results.push({ recipientId, status: 'failed', error: 'Recipient not found' });
        continue;
      }

      let outcome: RecipientSendResult;
      if (!(await this.recipients.isOptedIn(recipientId, channel))) {
        // Consent rule (Step 219): never contact someone who unsubscribed from this channel.
        outcome = { recipientId, status: 'skipped', error: `Recipient opted out of ${channel}` };
      } else {
        const result = await sender.send(recipient, message);
        outcome =
          result.status === 'sent'
            ? { recipientId, status: 'sent', messageId: result.messageId }
            : { recipientId, status: 'failed', error: result.error };
      }

      await this.deliveries.record({
        recipientId,
        recipientName: recipient.name,
        channel,
        message,
        status: outcome.status,
        ...(outcome.messageId ? { messageId: outcome.messageId } : {}),
        ...(outcome.error ? { error: outcome.error } : {}),
      });
      results.push(outcome);
    }
    return results;
  }
}
