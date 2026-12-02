import type { DeliveryRepository } from '../../src/modules/delivery/delivery.repository';
import type {
  DeliveryListFilter,
  DeliveryLog,
  DeliveryPageResult,
  NewDeliveryLog,
} from '../../src/modules/delivery/delivery.types';
import type { PageOptions } from '../../src/shared/types/common';

/** In-memory fake of DeliveryRepository for unit tests (Step 208). */
export class InMemoryDeliveryRepository implements DeliveryRepository {
  readonly logs: DeliveryLog[] = [];

  async create(log: NewDeliveryLog): Promise<DeliveryLog> {
    const stored: DeliveryLog = { ...log, id: String(this.logs.length + 1), createdAt: new Date() };
    this.logs.push(stored);
    return stored;
  }

  async findPage(
    filter: DeliveryListFilter,
    { skip, limit }: PageOptions,
  ): Promise<DeliveryPageResult> {
    const matching = this.logs
      .filter((log) => !filter.channel || log.channel === filter.channel)
      .filter((log) => !filter.status || log.status === filter.status)
      .filter((log) => !filter.recipientId || log.recipientId === filter.recipientId)
      .reverse();
    return { items: matching.slice(skip, skip + limit), total: matching.length };
  }
}
