import type { IRecipientService, Recipient } from '../../src/modules/recipient';
import type { Channel } from '../../src/shared/types/channel';

/**
 * step6a — the PAIN of a fat interface (Step 219).
 * ChannelService only calls findManyByIds() and isOptedIn(), but because it depends on
 * IRecipientService this fake must implement ALL 11 methods. Nine of them are dead weight,
 * and every new method added to IRecipientService breaks this file.
 * Step 221 (step6b) deletes this fake.
 */
function notUsed(): never {
  throw new Error('Not used by ChannelService — but the fat interface forces us to write it');
}

export class FakeRecipientService implements IRecipientService {
  constructor(
    private readonly recipients: Recipient[],
    private readonly optedOut: Array<{ id: string; channel: Channel }> = [],
  ) {}

  async findManyByIds(ids: string[]): Promise<Recipient[]> {
    return this.recipients.filter((recipient) => ids.includes(recipient.id));
  }

  async isOptedIn(id: string, channel: Channel): Promise<boolean> {
    return !this.optedOut.some((entry) => entry.id === id && entry.channel === channel);
  }

  // ---- 9 methods ChannelService never calls ----
  list = notUsed;
  getById = notUsed;
  create = notUsed;
  update = notUsed;
  softDelete = notUsed;
  listTags = notUsed;
  createMany = notUsed;
  getConsents = notUsed;
  setConsent = notUsed;
}
