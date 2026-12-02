import { MongoConsentRepository } from './consent.repository';

// Public API of the consent module.
export const consentRepository = new MongoConsentRepository();
export type { ConsentRepository } from './consent.repository';
export type { ConsentMap, ConsentRecord } from './consent.types';
