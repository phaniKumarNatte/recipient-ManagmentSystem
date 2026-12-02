import { ChannelService } from '../../../src/modules/channel/channel.service';
import { RecipientService } from '../../../src/modules/recipient';
import { InMemoryRecipientRepository } from '../../fakes/InMemoryRecipientRepository';
import { FakeSender } from '../../fakes/FakeSender';

describe('ChannelService', () => {
  let repository: InMemoryRecipientRepository;
  let emailSender: FakeSender;
  let smsSender: FakeSender;
  let service: ChannelService;

  beforeEach(() => {
    repository = new InMemoryRecipientRepository();
    emailSender = new FakeSender('email', ['bad@example.com']);
    smsSender = new FakeSender('sms');
    service = new ChannelService({ email: emailSender, sms: smsSender }, new RecipientService(repository));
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
});
