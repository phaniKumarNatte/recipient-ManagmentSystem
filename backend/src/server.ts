import type { Server } from 'node:http';
import { app } from './app';
import { config } from './shared/config';
import { connectDatabase, disconnectDatabase } from './shared/db/connect';
import { logger } from './shared/utils/logger';

/** server.ts connects to MongoDB first, then starts listening (Steps 38 and 43). */
async function start(): Promise<void> {
  let server: Server;
  try {
    await connectDatabase(config.mongoUri);
    server = app.listen(config.port, () => {
      logger.info(`API listening on http://localhost:${config.port}`, { env: config.nodeEnv });
    });
  } catch (error: unknown) {
    logger.error('Failed to start the server', {
      message: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }

  /**
   * Graceful shutdown (Step 235): on Ctrl+C or when a host stops the container,
   * stop accepting new requests, let running ones finish, then close MongoDB.
   */
  function shutdown(signal: string): void {
    logger.info(`${signal} received, shutting down…`);
    server.close(() => {
      disconnectDatabase()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    });
    // Safety net: force exit if something keeps the server open too long.
    setTimeout(() => process.exit(1), 10_000).unref();
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void start();
