import { Schema, Types, model } from 'mongoose';
import { CHANNELS, type Channel } from '../../shared/types/channel';

export interface ConsentDocumentShape {
  recipientId: Types.ObjectId;
  channel: Channel;
  optedIn: boolean;
  updatedAt: Date;
}

const consentSchema = new Schema<ConsentDocumentShape>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'Recipient', required: true },
    channel: { type: String, enum: CHANNELS, required: true },
    optedIn: { type: Boolean, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

// At most ONE consent record per recipient per channel (Step 216).
consentSchema.index({ recipientId: 1, channel: 1 }, { unique: true });

export const ConsentModel = model<ConsentDocumentShape>('Consent', consentSchema);
