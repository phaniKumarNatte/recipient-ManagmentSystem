import type { ConsentChecker } from '../../src/modules/consent';
import type { Channel } from '../../src/shared/types/channel';

/** step6b: the whole fake is one method — compare with the 11-method FakeRecipientService of step6a. */
export class FakeConsentChecker implements ConsentChecker {
  constructor(private readonly optedOut: Array<{ id: string; channel: Channel }> = []) {}

  async isOptedIn(recipientId: string, channel: Channel): Promise<boolean> {
    return !this.optedOut.some((entry) => entry.id === recipientId && entry.channel === channel);
  }
}
