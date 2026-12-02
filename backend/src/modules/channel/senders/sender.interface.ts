import type { Recipient } from '../../recipient';
import type { Channel } from '../../../shared/types/channel';

export type { Channel } from '../../../shared/types/channel';

/**
 * The outcome of ONE send attempt (Step 195).
 * A discriminated union: check `status` and TypeScript knows which other fields exist.
 */
export type SendResult =
  | { status: 'sent'; messageId: string }
  | { status: 'failed'; error: string };

/**
 * SOLID (OCP + LSP, Step 195): every channel implements this interface.
 *
 * Contract (the same lesson as the Importer contract in Step 192):
 * - `send` NEVER throws because of the recipient's data (missing email/phone, too long…).
 *   It resolves to `{ status: 'failed', error }` instead, so one bad recipient can't stop a batch.
 * - On success it resolves to `{ status: 'sent', messageId }`.
 */
export interface MessageSender {
  readonly channel: Channel;
  send(to: Recipient, message: string): Promise<SendResult>;
}
