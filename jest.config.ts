import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.ts', '**/*.spec.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.interface.ts',
    '!src/**/index.ts',
    '!src/generated/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  projects: [
    '<rootDir>/packages/cache',
    '<rootDir>/packages/database',
    '<rootDir>/packages/logger',
    '<rootDir>/packages/naver-works',
    '<rootDir>/packages/server',
    '<rootDir>/packages/storage',
    '<rootDir>/packages/utils',
    '<rootDir>/packages/validation',
    '<rootDir>/example',
  ],
};

export default config;
