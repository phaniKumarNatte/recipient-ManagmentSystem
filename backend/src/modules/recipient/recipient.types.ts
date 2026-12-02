import type { Paginated } from '../../shared/types/common';
import type { Channel } from '../../shared/types/channel';
import type { ConsentMap } from '../consent';
import type {
  CreateRecipientInput,
  ListRecipientsQuery,
  UpdateRecipientInput,
} from './recipient.validation';

/** A recipient as the rest of the app sees it: a plain object, not a Mongoose document. */
export interface Recipient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

/** Data needed to store a new recipient (already validated and normalized). */
export interface NewRecipientData {
  name: string;
  email: string;
  phone?: string;
  tags: string[];
}

/** Changes to apply to a recipient. `phone: null` means "remove the phone". */
export interface RecipientChanges {
  name?: string;
  email?: string;
  phone?: string | null;
  tags?: string[];
}

/** What the list can be filtered by (search, tag, created-at range). */
export interface RecipientListFilter {
  search?: string;
  tag?: string;
  createdFrom?: string;
  createdTo?: string;
}

export type { PageOptions } from '../../shared/types/common';

export interface RecipientPageResult {
  items: Recipient[];
  total: number;
}

/*
 * ============================================================================
 *  step6a — a FAT interface (Interface Segregation violation, on purpose)
 * ----------------------------------------------------------------------------
 *  Everything RecipientService can do, in one interface. ChannelService depends
 *  on ALL of it although it only calls findManyByIds() and isOptedIn().
 *  Its test fake must implement 11 methods. We split it in Step 221 (step6b).
 * ============================================================================
 */
export interface IRecipientService {
  list(query: ListRecipientsQuery): Promise<Paginated<Recipient>>;
  getById(id: string): Promise<Recipient>;
  findManyByIds(ids: string[]): Promise<Recipient[]>;
  create(input: CreateRecipientInput): Promise<Recipient>;
  update(id: string, input: UpdateRecipientInput): Promise<Recipient>;
  softDelete(id: string): Promise<{ id: string; deletedAt: Date }>;
  listTags(): Promise<string[]>;
  createMany(
    inputs: Array<CreateRecipientInput & { row: number }>,
  ): Promise<{ importedCount: number; errors: Array<{ row: number; message: string }> }>;
  getConsents(id: string): Promise<ConsentMap>;
  setConsent(id: string, channel: Channel, optedIn: boolean): Promise<ConsentMap>;
  isOptedIn(id: string, channel: Channel): Promise<boolean>;
}
