import { Schema, model } from 'mongoose';

/** Shape of a recipient document in MongoDB (Step 102). */
export interface RecipientDocumentShape {
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const recipientSchema = new Schema<RecipientDocumentShape>(
  {
    name: { type: String, required: true, trim: true },
    // unique creates a unique index: the database itself rejects duplicate emails.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    tags: { type: [String], default: [] },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

// Indexes (Step 232): the list query filters on isDeleted and sorts by createdAt;
// the tag filter and the tags dropdown read `tags`.
recipientSchema.index({ isDeleted: 1, createdAt: -1 });
recipientSchema.index({ tags: 1 });

// Clean JSON for clients: `id` instead of `_id`, no __v, no internal soft-delete flags.
recipientSchema.set('toJSON', {
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.isDeleted;
    return ret;
  },
});

export const RecipientModel = model<RecipientDocumentShape>('Recipient', recipientSchema);
