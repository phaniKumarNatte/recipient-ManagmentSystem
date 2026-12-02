import { Schema, Types, model } from 'mongoose';
import { CHANNELS, type Channel } from '../../shared/types/channel';
import { DELIVERY_STATUSES, type DeliveryStatus } from './delivery.types';

export interface DeliveryLogDocumentShape {
  recipientId: Types.ObjectId;
  recipientName: string;
  channel: Channel;
  message: string;
  status: DeliveryStatus;
  messageId?: string;
  error?: string;
  createdAt: Date;
}

const deliveryLogSchema = new Schema<DeliveryLogDocumentShape>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'Recipient', required: true },
    recipientName: { type: String, required: true },
    channel: { type: String, enum: CHANNELS, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: DELIVERY_STATUSES, required: true },
    messageId: { type: String },
    error: { type: String },
  },
  // Logs are never edited, so we only need createdAt.
  { timestamps: { createdAt: true, updatedAt: false } },
);

// The two queries we run: "newest first" and "history of one recipient".
deliveryLogSchema.index({ createdAt: -1 });
deliveryLogSchema.index({ recipientId: 1, createdAt: -1 });

export const DeliveryLogModel = model<DeliveryLogDocumentShape>('DeliveryLog', deliveryLogSchema);
