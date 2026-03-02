import type { Config } from 'jest';

const config: Config = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    testMatch: ['**/__tests__/**/*.test.ts'],
    clearMocks: true,
    // Keep tests serial for now since they share a DB.
    maxWorkers: 1,
    forceExit: true,
};

export default config;
