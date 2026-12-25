// UI tests: the built page with made-up data. Run `pnpm build` first, then `pnpm test:ui`.
module.exports = {
  testDir: __dirname,
  testMatch: '*.e2e.js',
  outputDir: '../../node_modules/.cache/ui-tests',
  fullyParallel: true,
  workers: 4,
  timeout: 20000,
  expect: { timeout: 4000 },
  reporter: 'line',
  use: { channel: process.env.UI_BROWSER || 'msedge', viewport: { width: 1280, height: 820 }, permissions: ['clipboard-read', 'clipboard-write'] }
}
