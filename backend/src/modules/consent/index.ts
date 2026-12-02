import { MongoConsentRepository } from './consent.repository';
import { RepositoryConsentChecker } from './consent.checker';

// Public API of the consent module.
export const consentRepository = new MongoConsentRepository();
export const consentChecker = new RepositoryConsentChecker(consentRepository);
export type { ConsentRepository } from './consent.repository';
export type { ConsentChecker } from './consent.checker';
export type { ConsentMap, ConsentRecord } from './consent.types';
