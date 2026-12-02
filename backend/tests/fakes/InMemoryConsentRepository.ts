import type { ConsentRepository } from '../../src/modules/consent/consent.repository';
import type { ConsentRecord } from '../../src/modules/consent/consent.types';
import type { Channel } from '../../src/shared/types/channel';

/** In-memory fake of ConsentRepository (Step 216). */
export class InMemoryConsentRepository implements ConsentRepository {
  readonly records: ConsentRecord[] = [];

  async findForRecipient(recipientId: string): Promise<ConsentRecord[]> {
    return this.records.filter((record) => record.recipientId === recipientId);
  }

  async setOptIn(recipientId: string, channel: Channel, optedIn: boolean): Promise<void> {
    const existing = this.records.find(
      (r) => r.recipientId === recipientId && r.channel === channel,
    );
    if (existing) existing.optedIn = optedIn;
    else this.records.push({ recipientId, channel, optedIn });
  }
}
