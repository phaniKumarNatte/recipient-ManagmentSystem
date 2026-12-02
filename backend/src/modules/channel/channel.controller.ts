import type { Request, Response } from 'express';
import type { ChannelService } from './channel.service';
import type { SendMessageInput } from './channel.validation';

/** POST /api/messages/send (Step 199) */
export class ChannelController {
  constructor(private readonly service: ChannelService) {}

  send = async (req: Request, res: Response): Promise<void> => {
    const { recipientIds, channel, message } = req.body as SendMessageInput;
    const results = await this.service.sendToRecipients(recipientIds, channel, message);
    res.status(200).json({ success: true, data: { results } });
  };
}
