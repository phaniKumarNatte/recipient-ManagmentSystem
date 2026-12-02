import type { RecipientRepository } from './recipient.repository';
import { conflict, notFound } from '../../shared/utils/ApiError';
import type { Paginated } from '../../shared/types/common';
import type { IRecipientService, Recipient, RecipientChanges } from './recipient.types';
import type { ConsentMap, ConsentRepository } from '../consent';
import { CHANNELS, type Channel } from '../../shared/types/channel';
import type {
  CreateRecipientInput,
  ListRecipientsQuery,
  UpdateRecipientInput,
} from './recipient.validation';

const DUPLICATE_EMAIL_MESSAGE = 'A recipient with this email already exists';

/** Lowercase + remove duplicates: "VIP", "vip" → "vip". */
function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map((tag) => tag.toLowerCase()))];
}

/**
 * Business rules for recipients (Step 162).
 * SRP: it decides WHAT should happen (unique emails, soft delete, pagination math).
 * It knows nothing about Express (no req/res) and nothing about Mongoose queries.
 */
export class RecipientService implements IRecipientService {
  /**
   * SOLID (DIP, Step 168): the service receives its repository from outside and only knows the
   * INTERFACE. Production passes MongoRecipientRepository; unit tests pass an in-memory fake.
   */
  constructor(
    private readonly repository: RecipientRepository,
    private readonly consents: ConsentRepository,
  ) {}

  async list(query: ListRecipientsQuery): Promise<Paginated<Recipient>> {
    const { page, limit, ...filter } = query;
    const { items, total } = await this.repository.findPage(filter, {
      skip: (page - 1) * limit,
      limit,
    });
    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  async getById(id: string): Promise<Recipient> {
    const recipient = await this.repository.findActiveById(id);
    if (!recipient) throw notFound('Recipient not found');
    return recipient;
  }

  /** Used by the channel module to load the recipients of a send request (Step 199). */
  findManyByIds(ids: string[]): Promise<Recipient[]> {
    return this.repository.findActiveByIds(ids);
  }

  async create(input: CreateRecipientInput): Promise<Recipient> {
    // Rule: an email can belong to only one recipient — soft-deleted ones included.
    const existing = await this.repository.findByEmail(input.email);
    if (existing) throw conflict('DUPLICATE_EMAIL', DUPLICATE_EMAIL_MESSAGE);

    return this.repository.create({ ...input, tags: normalizeTags(input.tags) });
  }

  async update(id: string, input: UpdateRecipientInput): Promise<Recipient> {
    if (input.email) {
      const owner = await this.repository.findByEmail(input.email);
      if (owner && owner.id !== id) throw conflict('DUPLICATE_EMAIL', DUPLICATE_EMAIL_MESSAGE);
    }

    const changes: RecipientChanges = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.tags !== undefined ? { tags: normalizeTags(input.tags) } : {}),
      // '' from the API means "remove the phone"
      ...(input.phone !== undefined ? { phone: input.phone === '' ? null : input.phone } : {}),
    };

    const updated = await this.repository.update(id, changes);
    if (!updated) throw notFound('Recipient not found');
    return updated;
  }

  async softDelete(id: string): Promise<{ id: string; deletedAt: Date }> {
    const deletedAt = new Date();
    const deleted = await this.repository.softDelete(id, deletedAt);
    if (!deleted) throw notFound('Recipient not found');
    return { id, deletedAt };
  }

  listTags(): Promise<string[]> {
    return this.repository.distinctTags();
  }

  /**
   * Saves many already-validated recipients (bulk import, Step 180).
   * Emails that already exist become row errors instead of failing the whole import.
   */
  async createMany(
    inputs: Array<CreateRecipientInput & { row: number }>,
  ): Promise<{ importedCount: number; errors: Array<{ row: number; message: string }> }> {
    const taken = new Set(
      await this.repository.findExistingEmails(inputs.map((input) => input.email)),
    );
    const errors: Array<{ row: number; message: string }> = [];
    const toInsert = [];

    for (const { row, ...input } of inputs) {
      if (taken.has(input.email)) {
        errors.push({ row, message: DUPLICATE_EMAIL_MESSAGE });
      } else {
        toInsert.push({ ...input, tags: normalizeTags(input.tags) });
      }
    }

    const importedCount = await this.repository.createMany(toInsert);
    return { importedCount, errors };
  }

  // --- Consent (Phase 28) ----------------------------------------------------------------

  /** Opt-out model: a channel without a record counts as opted in (Step 217). */
  async getConsents(id: string): Promise<ConsentMap> {
    await this.getById(id); // 404 if the recipient does not exist
    const records = await this.consents.findForRecipient(id);
    const map = Object.fromEntries(CHANNELS.map((channel) => [channel, true])) as ConsentMap;
    for (const record of records) map[record.channel] = record.optedIn;
    return map;
  }

  async setConsent(id: string, channel: Channel, optedIn: boolean): Promise<ConsentMap> {
    await this.getById(id);
    await this.consents.setOptIn(id, channel, optedIn);
    return this.getConsents(id);
  }

  async isOptedIn(id: string, channel: Channel): Promise<boolean> {
    const records = await this.consents.findForRecipient(id);
    return records.find((record) => record.channel === channel)?.optedIn ?? true;
  }
}
