import type { RecipientRepository } from '../../src/modules/recipient/recipient.repository';
import type {
  NewRecipientData,
  PageOptions,
  Recipient,
  RecipientChanges,
  RecipientListFilter,
  RecipientPageResult,
} from '../../src/modules/recipient/recipient.types';

interface StoredRecipient extends Recipient {
  isDeleted: boolean;
  deletedAt?: Date;
}

/**
 * A FAKE repository for unit tests (Step 169): a real, working implementation of the
 * RecipientRepository interface that keeps data in an array instead of MongoDB.
 * Fast, no database, no network — and the service can't tell the difference (that's DIP).
 */
export class InMemoryRecipientRepository implements RecipientRepository {
  private readonly records: StoredRecipient[] = [];
  private nextId = 1;
  /** Lets tests control "now" so ordering by createdAt is predictable. */
  private clock = Date.UTC(2026, 0, 1);

  /** Test helper: put data in directly, bypassing the service. */
  seed(data: NewRecipientData & { isDeleted?: boolean; createdAt?: Date }): Recipient {
    const createdAt = data.createdAt ?? new Date((this.clock += 1000));
    const record: StoredRecipient = {
      id: String(this.nextId++),
      name: data.name,
      email: data.email,
      ...(data.phone ? { phone: data.phone } : {}),
      tags: [...data.tags],
      createdAt,
      updatedAt: createdAt,
      isDeleted: data.isDeleted ?? false,
    };
    this.records.push(record);
    return this.toRecipient(record);
  }

  /** Test helper: read the raw stored record (including isDeleted). */
  findRaw(id: string): StoredRecipient | undefined {
    return this.records.find((record) => record.id === id);
  }

  async findActiveById(id: string): Promise<Recipient | null> {
    const record = this.records.find((r) => r.id === id && !r.isDeleted);
    return record ? this.toRecipient(record) : null;
  }

  async findActiveByIds(ids: string[]): Promise<Recipient[]> {
    return this.records
      .filter((r) => ids.includes(r.id) && !r.isDeleted)
      .map((r) => this.toRecipient(r));
  }

  async findByEmail(email: string): Promise<Recipient | null> {
    const record = this.records.find((r) => r.email === email);
    return record ? this.toRecipient(record) : null;
  }

  async create(data: NewRecipientData): Promise<Recipient> {
    return this.seed(data);
  }

  async update(id: string, changes: RecipientChanges): Promise<Recipient | null> {
    const record = this.records.find((r) => r.id === id && !r.isDeleted);
    if (!record) return null;

    const { phone, ...rest } = changes;
    Object.assign(record, rest);
    if (phone === null) delete record.phone;
    else if (phone !== undefined) record.phone = phone;
    record.updatedAt = new Date((this.clock += 1000));
    return this.toRecipient(record);
  }

  async softDelete(id: string, deletedAt: Date): Promise<boolean> {
    const record = this.records.find((r) => r.id === id && !r.isDeleted);
    if (!record) return false;
    record.isDeleted = true;
    record.deletedAt = deletedAt;
    return true;
  }

  async findPage(
    filter: RecipientListFilter,
    { skip, limit }: PageOptions,
  ): Promise<RecipientPageResult> {
    const search = filter.search?.toLowerCase();
    const matching = this.records
      .filter((r) => !r.isDeleted)
      .filter((r) => !search || r.name.toLowerCase().includes(search) || r.email.includes(search))
      .filter((r) => !filter.tag || r.tags.includes(filter.tag))
      .filter(
        (r) =>
          !filter.createdFrom || r.createdAt >= new Date(`${filter.createdFrom}T00:00:00.000Z`),
      )
      .filter(
        (r) => !filter.createdTo || r.createdAt <= new Date(`${filter.createdTo}T23:59:59.999Z`),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      items: matching.slice(skip, skip + limit).map((r) => this.toRecipient(r)),
      total: matching.length,
    };
  }

  async distinctTags(): Promise<string[]> {
    const tags = new Set(this.records.filter((r) => !r.isDeleted).flatMap((r) => r.tags));
    return [...tags].sort((a, b) => a.localeCompare(b));
  }

  async findExistingEmails(emails: string[]): Promise<string[]> {
    return this.records.filter((r) => emails.includes(r.email)).map((r) => r.email);
  }

  async createMany(data: NewRecipientData[]): Promise<number> {
    data.forEach((item) => this.seed(item));
    return data.length;
  }

  private toRecipient({
    isDeleted: _deleted,
    deletedAt: _deletedAt,
    ...recipient
  }: StoredRecipient): Recipient {
    void _deleted;
    void _deletedAt;
    return { ...recipient, tags: [...recipient.tags] };
  }
}
