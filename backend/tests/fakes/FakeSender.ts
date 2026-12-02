import type { MessageSender, SendResult } from '../../src/modules/channel/senders/sender.interface';
import type { Recipient } from '../../src/modules/recipient';
import type { Channel } from '../../src/shared/types/channel';

/** A fake MessageSender that records every call and fails for emails listed in `failFor`. */
export class FakeSender implements MessageSender {
  readonly sent: Array<{ to: Recipient; message: string }> = [];

  constructor(
    readonly channel: Channel,
    private readonly failFor: string[] = [],
  ) {}

  async send(to: Recipient, message: string): Promise<SendResult> {
    this.sent.push({ to, message });
    if (this.failFor.includes(to.email)) {
      return { status: 'failed', error: 'Fake failure' };
    }
    return { status: 'sent', messageId: `fake_${this.sent.length}` };
  }
}
