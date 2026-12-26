module.exports = {
  clearMocks: true,
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testEnvironment: 'node',
  preset: 'ts-jest',
  // The real paths are relative to the built server (dist/app.js)
  moduleNameMapper: { '/helpers/paths$': '<rootDir>/tests/paths.ts' },
  globalSetup: '<rootDir>/tests/global-setup.js',
  globalTeardown: '<rootDir>/tests/global-teardown.js',
  setupFiles: ['dotenv/config']
}
