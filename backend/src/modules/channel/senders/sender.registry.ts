import type { Channel } from '../../../shared/types/channel';
import type { MessageSender } from './sender.interface';
import { EmailSender } from './email.sender';
import { SmsSender } from './sms.sender';

/**
 * Channel → sender (Step 198). Same pattern as the importer registry (Step 188):
 * a new channel (e.g. WhatsApp) = a new class + one line here. ChannelService never changes.
 */
export const senderRegistry: Record<Channel, MessageSender> = {
  email: new EmailSender(),
  sms: new SmsSender(),
};
