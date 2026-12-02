/** Tiny logger so the rest of the code never calls console directly (Step 39). */
type LogMeta = Record<string, unknown>;

function format(level: string, message: string, meta?: LogMeta): string {
  const time = new Date().toISOString();
  return meta
    ? `${time} [${level}] ${message} ${JSON.stringify(meta)}`
    : `${time} [${level}] ${message}`;
}

const silent = process.env.NODE_ENV === 'test';

export const logger = {
  info(message: string, meta?: LogMeta): void {
    if (!silent) console.log(format('INFO', message, meta));
  },
  warn(message: string, meta?: LogMeta): void {
    if (!silent) console.warn(format('WARN', message, meta));
  },
  error(message: string, meta?: LogMeta): void {
    if (!silent) console.error(format('ERROR', message, meta));
  },
};
