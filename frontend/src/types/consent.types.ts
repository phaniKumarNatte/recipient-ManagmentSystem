import type { Channel } from './message.types';

/** Per-channel consent (Step 218). true = opted in. */
export type ConsentMap = Record<Channel, boolean>;
