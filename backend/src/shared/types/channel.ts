/**
 * Message channels (Step 195). Lives in shared/types because several modules use it
 * (channel, delivery, consent) and a shared file avoids circular imports between them.
 */
export const CHANNELS = ['email', 'sms'] as const;
export type Channel = (typeof CHANNELS)[number];
