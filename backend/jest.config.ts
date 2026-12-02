import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  // Sets NODE_ENV=test and safe placeholder env vars before any test file loads.
  setupFiles: ['<rootDir>/tests/helpers/setupEnv.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.test.json' }],
  },
  clearMocks: true,
  // Coverage (Step 228): a guide to find untested code, not a gate.
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/**/*.d.ts'],
  coverageReporters: ['text-summary', 'html'],
};

export default config;
