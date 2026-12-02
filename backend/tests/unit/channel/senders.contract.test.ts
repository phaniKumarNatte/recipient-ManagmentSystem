import type { MessageSender } from '../../../src/modules/channel/senders/sender.interface';
import { EmailSender } from '../../../src/modules/channel/senders/email.sender';
import { SmsSender } from '../../../src/modules/channel/senders/sms.sender';
import type { Recipient } from '../../../src/modules/recipient';

/* Shared contract for every MessageSender (Steps 196–197, LSP — same idea as Step 192). */

const complete: Recipient = {
  id: 'r1',
  name: 'Ana',
  email: 'ana@example.com',
  phone: '+15551234567',
  tags: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const cases: Array<{ label: string; sender: MessageSender; missingField: Partial<Recipient> }> = [
  { label: 'EmailSender', sender: new EmailSender(), missingField: { email: '' } },
  { label: 'SmsSender', sender: new SmsSender(), missingField: { phone: undefined } },
];

describe.each(cases)('$label honors the MessageSender contract', ({ sender, missingField }) => {
  it('resolves to { status: "sent", messageId } for a complete recipient', async () => {
    const result = await sender.send(complete, 'Hello!');
    expect(result).toEqual({
      status: 'sent',
      messageId: expect.stringMatching(new RegExp(`^${sender.channel}_`)),
    });
  });

  it('resolves to { status: "failed", error } — never throws — when contact data is missing', async () => {
    const result = await sender.send({ ...complete, ...missingField }, 'Hello!');
    expect(result).toEqual({ status: 'failed', error: expect.any(String) });
  });

  it('gives every message a different id', async () => {
    const first = await sender.send(complete, 'a');
    const second = await sender.send(complete, 'b');
    expect(first).not.toEqual(second);
  });
});
