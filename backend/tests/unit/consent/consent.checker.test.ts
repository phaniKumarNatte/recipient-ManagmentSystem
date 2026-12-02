import { RepositoryConsentChecker } from '../../../src/modules/consent/consent.checker';
import { InMemoryConsentRepository } from '../../fakes/InMemoryConsentRepository';

describe('RepositoryConsentChecker', () => {
  it('treats a channel without a record as opted in (opt-out model)', async () => {
    const checker = new RepositoryConsentChecker(new InMemoryConsentRepository());
    await expect(checker.isOptedIn('r1', 'email')).resolves.toBe(true);
  });

  it('respects an explicit opt-out for that channel only', async () => {
    const consents = new InMemoryConsentRepository();
    await consents.setOptIn('r1', 'sms', false);
    const checker = new RepositoryConsentChecker(consents);

    await expect(checker.isOptedIn('r1', 'sms')).resolves.toBe(false);
    await expect(checker.isOptedIn('r1', 'email')).resolves.toBe(true);
  });
});
