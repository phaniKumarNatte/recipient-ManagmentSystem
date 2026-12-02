import { MongoDeliveryRepository } from './delivery.repository';
import { DeliveryService } from './delivery.service';
import { DeliveryController } from './delivery.controller';
import { createDeliveryRouter } from './delivery.routes';

// Manual wiring for the delivery module.
const deliveryService = new DeliveryService(new MongoDeliveryRepository());
const deliveryController = new DeliveryController(deliveryService);

export const deliveryRoutes = createDeliveryRouter(deliveryController);
export { deliveryService };
export { DeliveryService } from './delivery.service';
export type { DeliveryRepository } from './delivery.repository';
export type { DeliveryLog, DeliveryStatus, NewDeliveryLog } from './delivery.types';
