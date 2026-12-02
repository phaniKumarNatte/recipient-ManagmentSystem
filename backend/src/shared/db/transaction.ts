import mongoose, { type ClientSession } from 'mongoose';
import { logger } from '../utils/logger';

/*
 * OPTIONAL MongoDB transactions (Step 230).
 *
 * Transactions only work on a replica set (or Atlas). A plain local `mongod` is a
 * "standalone" server and rejects them. So we check once, and:
 *   - replica set  → run the work inside a transaction (all-or-nothing)
 *   - standalone   → run the work without one (same result when nothing fails half-way)
 *
 * To try transactions locally: start mongod with `--replSet rs0`, then run `rs.initiate()`
 * once in mongosh, and use MONGO_URI=mongodb://127.0.0.1:27017/recipient_management?replicaSet=rs0
 */
let supportsTransactions: boolean | undefined;

async function detectTransactionSupport(): Promise<boolean> {
  if (supportsTransactions !== undefined) return supportsTransactions;
  try {
    const db = mongoose.connection.db;
    if (!db) return false;
    const hello = await db.admin().command({ hello: 1 });
    supportsTransactions = typeof hello.setName === 'string';
  } catch {
    supportsTransactions = false;
  }
  logger.info(
    `MongoDB transactions ${supportsTransactions ? 'enabled (replica set)' : 'not available (standalone server)'}`,
  );
  return supportsTransactions;
}

/** Runs `work` in a transaction when possible; otherwise runs it without a session. */
export async function runInTransaction<T>(
  work: (session: ClientSession | undefined) => Promise<T>,
): Promise<T> {
  if (!(await detectTransactionSupport())) {
    return work(undefined);
  }
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}
