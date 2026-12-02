import type { Request, Response } from 'express';
import type { DeliveryService } from './delivery.service';
import type { ListDeliveriesQuery } from './delivery.validation';

/** GET /api/deliveries (Step 205) */
export class DeliveryController {
  constructor(private readonly service: DeliveryService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const page = await this.service.list(req.query as unknown as ListDeliveriesQuery);
    res.status(200).json({ success: true, data: page });
  };
}
