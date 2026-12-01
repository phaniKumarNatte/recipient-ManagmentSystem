import { app } from './app';
import { config } from './shared/config';
import { connectDatabase } from './shared/db/connect';
import { logger } from './shared/utils/logger';

/** server.ts connects to MongoDB first, then starts listening (Steps 38 and 43). */
async function start(): Promise<void> {
  try {
    await connectDatabase(config.mongoUri);
    app.listen(config.port, () => {
      logger.info(`API listening on http://localhost:${config.port}`, { env: config.nodeEnv });
    });
  } catch (error: unknown) {
    logger.error('Failed to start the server', {
      message: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

void start();
