import { ChannelService } from '../../../src/modules/channel/channel.service';
import { DeliveryService } from '../../../src/modules/delivery';
import type { Recipient } from '../../../src/modules/recipient';
import { FakeSender } from '../../fakes/FakeSender';
import { FakeConsentChecker } from '../../fakes/FakeConsentChecker';
import { InMemoryDeliveryRepository } from '../../fakes/InMemoryDeliveryRepository';

function recipient(id: string, email: string): Recipient {
  return {
    id,
    name: email.split('@')[0] ?? id,
    email,
    tags: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

const ana = recipient('r1', 'ana@example.com');
const bad = recipient('r2', 'bad@example.com');
const bo = recipient('r3', 'bo@example.com');

describe('ChannelService', () => {
  let emailSender: FakeSender;
  let smsSender: FakeSender;
  let deliveryLogs: InMemoryDeliveryRepository;
  let service: ChannelService;

  beforeEach(() => {
    emailSender = new FakeSender('email', ['bad@example.com']);
    smsSender = new FakeSender('sms');
    deliveryLogs = new InMemoryDeliveryRepository();
    service = new ChannelService(
      { email: emailSender, sms: smsSender },
      // step6b: two tiny fakes instead of one 11-method FakeRecipientService (ISP)
      { findManyByIds: async (ids) => [ana, bad, bo].filter((r) => ids.includes(r.id)) },
      new FakeConsentChecker([{ id: 'r3', channel: 'email' }]),
      new DeliveryService(deliveryLogs),
    );
  });

  it('uses the sender registered for the requested channel only', async () => {
    await service.sendToRecipients(['r1'], 'email', 'Hi');
    expect(emailSender.sent).toHaveLength(1);
    expect(smsSender.sent).toHaveLength(0);
  });

  it('returns one result per recipient, in request order', async () => {
    const results = await service.sendToRecipients(['r2', 'r1'], 'email', 'Hi');
    expect(results).toEqual([
      { recipientId: 'r2', status: 'failed', error: 'Fake failure' },
      { recipientId: 'r1', status: 'sent', messageId: expect.any(String) },
    ]);
  });

  it('reports unknown recipients as failed without calling the sender', async () => {
    const results = await service.sendToRecipients(['missing'], 'email', 'Hi');
    expect(results[0]).toMatchObject({ status: 'failed', error: 'Recipient not found' });
    expect(emailSender.sent).toHaveLength(0);
  });

  it('skips recipients who opted out of the channel, and logs them as skipped', async () => {
    const results = await service.sendToRecipients(['r3'], 'email', 'Hi');

    expect(results[0]).toEqual({
      recipientId: 'r3',
      status: 'skipped',
      error: 'Recipient opted out of email',
    });
    expect(emailSender.sent).toHaveLength(0);
    expect(deliveryLogs.logs[0]).toMatchObject({ recipientId: 'r3', status: 'skipped' });
  });

  it('still sends to an opted-out recipient on a channel they did not opt out of', async () => {
    const results = await service.sendToRecipients(['r3'], 'sms', 'Hi');
    expect(results[0]?.status).toBe('sent');
  });

  it('saves a delivery log for every attempt that reached a sender (sent and failed)', async () => {
    await service.sendToRecipients(['r1', 'r2', 'missing'], 'email', 'Hi');
    expect(deliveryLogs.logs).toEqual([
      expect.objectContaining({ recipientId: 'r1', status: 'sent', channel: 'email' }),
      expect.objectContaining({ recipientId: 'r2', status: 'failed', error: 'Fake failure' }),
    ]);
  });
});
