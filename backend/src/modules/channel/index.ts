import { recipientService } from '../recipient';
import { consentChecker } from '../consent';
import { deliveryService } from '../delivery';
import { ChannelService } from './channel.service';
import { ChannelController } from './channel.controller';
import { createChannelRouter } from './channel.routes';
import { senderRegistry } from './senders/sender.registry';

// Manual wiring for the channel module.
// recipientService is passed where a RecipientFinder is expected — it has findManyByIds(),
// so TypeScript accepts it (structural typing). ChannelService can't call anything else on it.
const channelService = new ChannelService(
  senderRegistry,
  recipientService,
  consentChecker,
  deliveryService,
);
const channelController = new ChannelController(channelService);

export const messageRoutes = createChannelRouter(channelController);
export type { MessageSender, SendResult } from './senders/sender.interface';
