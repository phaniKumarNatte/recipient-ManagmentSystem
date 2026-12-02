import { recipientService } from '../recipient';
import { deliveryService } from '../delivery';
import { ChannelService } from './channel.service';
import { ChannelController } from './channel.controller';
import { createChannelRouter } from './channel.routes';
import { senderRegistry } from './senders/sender.registry';

// Manual wiring for the channel module. Recipients come from the recipient module's index.ts.
const channelService = new ChannelService(senderRegistry, recipientService, deliveryService);
const channelController = new ChannelController(channelService);

export const messageRoutes = createChannelRouter(channelController);
export type { MessageSender, SendResult } from './senders/sender.interface';
