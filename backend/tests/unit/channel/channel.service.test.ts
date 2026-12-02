import { ChannelService } from '../../../src/modules/channel/channel.service';
import { RecipientService } from '../../../src/modules/recipient';
import { InMemoryRecipientRepository } from '../../fakes/InMemoryRecipientRepository';
import { FakeSender } from '../../fakes/FakeSender';
import { DeliveryService } from '../../../src/modules/delivery';
import { InMemoryDeliveryRepository } from '../../fakes/InMemoryDeliveryRepository';

describe('ChannelService', () => {
  let repository: InMemoryRecipientRepository;
  let emailSender: FakeSender;
  let smsSender: FakeSender;
  let service: ChannelService;
  let deliveryLogs: InMemoryDeliveryRepository;

  beforeEach(() => {
    repository = new InMemoryRecipientRepository();
    emailSender = new FakeSender('email', ['bad@example.com']);
    smsSender = new FakeSender('sms');
    deliveryLogs = new InMemoryDeliveryRepository();
    service = new ChannelService(
      { email: emailSender, sms: smsSender },
      new RecipientService(repository),
      new DeliveryService(deliveryLogs),
    );
  });

  it('uses the sender registered for the requested channel only', async () => {
    const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });

    await service.sendToRecipients([ana.id], 'email', 'Hi');

    expect(emailSender.sent).toHaveLength(1);
    expect(smsSender.sent).toHaveLength(0);
  });

  it('returns one result per recipient, in request order', async () => {
    const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });
    const bad = repository.seed({ name: 'Bad', email: 'bad@example.com', tags: [] });

    const results = await service.sendToRecipients([bad.id, ana.id], 'email', 'Hi');

    expect(results).toEqual([
      { recipientId: bad.id, status: 'failed', error: 'Fake failure' },
      { recipientId: ana.id, status: 'sent', messageId: expect.any(String) },
    ]);
  });

  it('reports unknown and soft-deleted recipients as failed without calling the sender', async () => {
    const gone = repository.seed({ name: 'Gone', email: 'gone@example.com', tags: [], isDeleted: true });

    const results = await service.sendToRecipients(['missing', gone.id], 'email', 'Hi');

    expect(results.map((r) => r.error)).toEqual(['Recipient not found', 'Recipient not found']);
    expect(emailSender.sent).toHaveLength(0);
  });

  it('saves a delivery log for every attempt that reached a sender (sent and failed)', async () => {
    const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });
    const bad = repository.seed({ name: 'Bad', email: 'bad@example.com', tags: [] });

    await service.sendToRecipients([ana.id, bad.id, 'missing'], 'email', 'Hi');

    expect(deliveryLogs.logs).toEqual([
      expect.objectContaining({ recipientId: ana.id, recipientName: 'Ana', status: 'sent', channel: 'email' }),
      expect.objectContaining({ recipientId: bad.id, status: 'failed', error: 'Fake failure' }),
    ]);
  });
});
