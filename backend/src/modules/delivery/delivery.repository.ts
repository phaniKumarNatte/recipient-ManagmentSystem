import { DeliveryLogModel, type DeliveryLogDocumentShape } from './delivery.model';
import type { PageOptions } from '../../shared/types/common';
import type {
  DeliveryListFilter,
  DeliveryLog,
  DeliveryPageResult,
  NewDeliveryLog,
} from './delivery.types';

/**
 * Storage contract for delivery logs (Step 203).
 * We start with interface + Mongo class right away: DIP was already learned in Phase 22,
 * so the "problem first" step isn't needed again — this is now our normal way of working.
 */
export interface DeliveryRepository {
  create(log: NewDeliveryLog): Promise<DeliveryLog>;
  findPage(filter: DeliveryListFilter, options: PageOptions): Promise<DeliveryPageResult>;
}

type StoredLog = DeliveryLogDocumentShape & { _id: { toString(): string } };

function toDeliveryLog(doc: StoredLog): DeliveryLog {
  return {
    id: doc._id.toString(),
    recipientId: doc.recipientId.toString(),
    recipientName: doc.recipientName,
    channel: doc.channel,
    message: doc.message,
    status: doc.status,
    ...(doc.messageId ? { messageId: doc.messageId } : {}),
    ...(doc.error ? { error: doc.error } : {}),
    createdAt: doc.createdAt,
  };
}

export class MongoDeliveryRepository implements DeliveryRepository {
  async create(log: NewDeliveryLog): Promise<DeliveryLog> {
    const doc = await DeliveryLogModel.create(log);
    return toDeliveryLog(doc.toObject<StoredLog>());
  }

  async findPage(
    filter: DeliveryListFilter,
    { skip, limit }: PageOptions,
  ): Promise<DeliveryPageResult> {
    const query: Record<string, unknown> = {};
    if (filter.channel) query.channel = filter.channel;
    if (filter.status) query.status = filter.status;
    if (filter.recipientId) query.recipientId = filter.recipientId;

    const [docs, total] = await Promise.all([
      DeliveryLogModel.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean<StoredLog[]>(),
      DeliveryLogModel.countDocuments(query),
    ]);
    return { items: docs.map(toDeliveryLog), total };
  }
}
