import { RecipientModel, type RecipientDocumentShape } from './recipient.model';
import { escapeRegex } from '../../shared/utils/escapeRegex';
import { runInTransaction } from '../../shared/db/transaction';
import type {
  NewRecipientData,
  PageOptions,
  Recipient,
  RecipientChanges,
  RecipientListFilter,
  RecipientPageResult,
} from './recipient.types';

type StoredRecipient = RecipientDocumentShape & { _id: { toString(): string } };

/** Converts a database document into the plain Recipient object the rest of the app uses. */
function toRecipient(doc: StoredRecipient): Recipient {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    ...(doc.phone ? { phone: doc.phone } : {}),
    tags: doc.tags,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/** Builds the MongoDB filter for the list. Only ACTIVE (not soft-deleted) recipients. */
function buildListFilter(filter: RecipientListFilter): Record<string, unknown> {
  const query: Record<string, unknown> = { isDeleted: false };
  if (filter.search) {
    const pattern = new RegExp(escapeRegex(filter.search), 'i');
    query.$or = [{ name: pattern }, { email: pattern }];
  }
  if (filter.tag) {
    query.tags = filter.tag;
  }
  if (filter.createdFrom || filter.createdTo) {
    const range: Record<string, Date> = {};
    if (filter.createdFrom) range.$gte = new Date(`${filter.createdFrom}T00:00:00.000Z`);
    if (filter.createdTo) range.$lte = new Date(`${filter.createdTo}T23:59:59.999Z`);
    query.createdAt = range;
  }
  return query;
}

/**
 * SOLID (DIP, Step 167): the CONTRACT the service depends on.
 * It describes WHAT storage can do, not HOW. The service only knows this interface;
 * MongoRecipientRepository (below) and InMemoryRecipientRepository (tests) both implement it.
 */
export interface RecipientRepository {
  findActiveById(id: string): Promise<Recipient | null>;
  /** Active recipients with these ids (missing or deleted ids are simply left out). (Step 199) */
  findActiveByIds(ids: string[]): Promise<Recipient[]>;
  /** Includes soft-deleted recipients: a deleted recipient still owns its email. */
  findByEmail(email: string): Promise<Recipient | null>;
  create(data: NewRecipientData): Promise<Recipient>;
  /** Returns null when there is no ACTIVE recipient with this id. */
  update(id: string, changes: RecipientChanges): Promise<Recipient | null>;
  /** Returns false when there was no active recipient to delete. */
  softDelete(id: string, deletedAt: Date): Promise<boolean>;
  /** Newest first. Only active recipients. */
  findPage(filter: RecipientListFilter, options: PageOptions): Promise<RecipientPageResult>;
  /** Sorted, distinct tags of active recipients. */
  distinctTags(): Promise<string[]>;
  /** Which of these emails are already taken (soft-deleted recipients included)? (Step 180) */
  findExistingEmails(emails: string[]): Promise<string[]>;
  /** Bulk insert (Step 180). Returns how many were stored. */
  createMany(data: NewRecipientData[]): Promise<number>;
}

/**
 * The MongoDB implementation (Steps 161, 167): the only code that talks to MongoDB about recipients.
 * SRP: it knows HOW data is stored; it knows nothing about HTTP or business rules.
 */
export class MongoRecipientRepository implements RecipientRepository {
  async findActiveById(id: string): Promise<Recipient | null> {
    const doc = await RecipientModel.findOne({ _id: id, isDeleted: false }).lean<StoredRecipient>();
    return doc ? toRecipient(doc) : null;
  }

  async findActiveByIds(ids: string[]): Promise<Recipient[]> {
    const docs = await RecipientModel.find({ _id: { $in: ids }, isDeleted: false }).lean<
      StoredRecipient[]
    >();
    return docs.map(toRecipient);
  }

  /** Includes soft-deleted recipients: a deleted recipient still owns its email. */
  async findByEmail(email: string): Promise<Recipient | null> {
    const doc = await RecipientModel.findOne({ email }).lean<StoredRecipient>();
    return doc ? toRecipient(doc) : null;
  }

  async create(data: NewRecipientData): Promise<Recipient> {
    const doc = await RecipientModel.create(data);
    return toRecipient(doc.toObject<StoredRecipient>());
  }

  async update(id: string, changes: RecipientChanges): Promise<Recipient | null> {
    const { phone, ...rest } = changes;
    const set: Record<string, unknown> = { ...rest };
    const update: Record<string, unknown> = { $set: set };
    if (phone === null) update.$unset = { phone: 1 };
    else if (phone !== undefined) set.phone = phone;

    const doc = await RecipientModel.findOneAndUpdate({ _id: id, isDeleted: false }, update, {
      new: true,
      runValidators: true,
    }).lean<StoredRecipient>();
    return doc ? toRecipient(doc) : null;
  }

  /** Returns false when there was no active recipient to delete. */
  async softDelete(id: string, deletedAt: Date): Promise<boolean> {
    const result = await RecipientModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt } },
    );
    return result.modifiedCount === 1;
  }

  async findPage(
    filter: RecipientListFilter,
    { skip, limit }: PageOptions,
  ): Promise<RecipientPageResult> {
    const query = buildListFilter(filter);
    const [docs, total] = await Promise.all([
      RecipientModel.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean<StoredRecipient[]>(),
      RecipientModel.countDocuments(query),
    ]);
    return { items: docs.map(toRecipient), total };
  }

  async distinctTags(): Promise<string[]> {
    const tags: string[] = await RecipientModel.distinct('tags', { isDeleted: false });
    return tags.sort((a, b) => a.localeCompare(b));
  }

  async findExistingEmails(emails: string[]): Promise<string[]> {
    if (emails.length === 0) return [];
    const docs = await RecipientModel.find({ email: { $in: emails } }, { email: 1 }).lean<
      Array<{ email: string }>
    >();
    return docs.map((doc) => doc.email);
  }

  async createMany(data: NewRecipientData[]): Promise<number> {
    if (data.length === 0) return 0;
    // Step 230: all-or-nothing when the server supports transactions (replica set);
    // a plain insert otherwise. The service never knows the difference (DIP).
    return runInTransaction(async (session) => {
      const inserted = await RecipientModel.insertMany(data, { ordered: true, session });
      return inserted.length;
    });
  }
}
