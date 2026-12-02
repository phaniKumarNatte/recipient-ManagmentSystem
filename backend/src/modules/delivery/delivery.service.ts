import type { Paginated } from '../../shared/types/common';
import type { DeliveryRepository } from './delivery.repository';
import type { DeliveryLog, NewDeliveryLog } from './delivery.types';
import type { ListDeliveriesQuery } from './delivery.validation';

/** Records and lists delivery attempts (Steps 204–205). */
export class DeliveryService {
  constructor(private readonly repository: DeliveryRepository) {}

  record(entry: NewDeliveryLog): Promise<DeliveryLog> {
    return this.repository.create(entry);
  }

  async list(query: ListDeliveriesQuery): Promise<Paginated<DeliveryLog>> {
    const { page, limit, ...filter } = query;
    const { items, total } = await this.repository.findPage(filter, {
      skip: (page - 1) * limit,
      limit,
    });
    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}
