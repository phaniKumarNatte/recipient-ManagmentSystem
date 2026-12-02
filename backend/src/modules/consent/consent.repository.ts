import { ConsentModel } from './consent.model';
import type { Channel } from '../../shared/types/channel';
import type { ConsentRecord } from './consent.types';

/** Storage contract for consent records (Step 216). */
export interface ConsentRepository {
  /** Only the records that exist; missing channels mean "opted in". */
  findForRecipient(recipientId: string): Promise<ConsentRecord[]>;
  setOptIn(recipientId: string, channel: Channel, optedIn: boolean): Promise<void>;
}

export class MongoConsentRepository implements ConsentRepository {
  async findForRecipient(recipientId: string): Promise<ConsentRecord[]> {
    const docs = await ConsentModel.find({ recipientId }).lean();
    return docs.map((doc) => ({
      recipientId: doc.recipientId.toString(),
      channel: doc.channel,
      optedIn: doc.optedIn,
    }));
  }

  async setOptIn(recipientId: string, channel: Channel, optedIn: boolean): Promise<void> {
    // upsert: create the record the first time, update it afterwards.
    await ConsentModel.updateOne({ recipientId, channel }, { $set: { optedIn } }, { upsert: true });
  }
}
