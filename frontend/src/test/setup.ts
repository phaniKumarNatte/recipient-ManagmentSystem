import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// We don't use `globals: true`, so React Testing Library can't auto-clean.
afterEach(() => {
  cleanup();
});
