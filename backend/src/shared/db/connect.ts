import mongoose from 'mongoose';
import { logger } from '../utils/logger';

export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri);
  logger.info('Connected to MongoDB', {
    host: mongoose.connection.host,
    db: mongoose.connection.name,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

const STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/** Human-readable connection state, used by the health check (Step 43). */
export function getDatabaseState(): string {
  return STATES[mongoose.connection.readyState] ?? 'unknown';
}
