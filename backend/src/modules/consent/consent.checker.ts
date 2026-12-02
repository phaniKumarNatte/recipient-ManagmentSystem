import type { Channel } from '../../shared/types/channel';
import type { ConsentRepository } from './consent.repository';

/**
 * SOLID (ISP, Step 221): the ONE question the channel service needs answered.
 * A consumer that only checks consent depends on this tiny interface — not on a
 * recipient service with 11 methods.
 */
export interface ConsentChecker {
  isOptedIn(recipientId: string, channel: Channel): Promise<boolean>;
}

/** Answers the question from stored consent records (opt-out model: no record = opted in). */
export class RepositoryConsentChecker implements ConsentChecker {
  constructor(private readonly consents: ConsentRepository) {}

  async isOptedIn(recipientId: string, channel: Channel): Promise<boolean> {
    const records = await this.consents.findForRecipient(recipientId);
    return records.find((record) => record.channel === channel)?.optedIn ?? true;
  }
}
