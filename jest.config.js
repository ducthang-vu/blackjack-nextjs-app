const nextJest = require('next/jest')

const createJestConfig = nextJest({ dir: './' })

module.exports = createJestConfig({
  clearMocks: true,
  // Logic tests run in Node; component tests opt into a DOM with `@jest-environment jsdom`.
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.{ts,tsx}'],
  coverageProvider: 'v8',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    '{game,store,services,utils,components,layout,pages}/**/*.{ts,tsx}',
    // Type declarations only: nothing to execute.
    '!utils/interfaces.tsx',
  ],
  coverageThreshold: {
    global: { lines: 100, branches: 100, statements: 100, functions: 100 },
  },
})
