// pnpm test
const { test } = require('node:test')
const assert = require('node:assert')
const { isNewer, INSTALLER_ARGS } = require('../updater')
const { build } = require('../package.json')

const current = '2026.12.25-r281.5f0455505b'

test('only a later release is an update', () => {
  assert.equal(isNewer('v2026.12.25-r282.aaaaaaaaaa', current), true)
  assert.equal(isNewer('v2026.12.26-r281.aaaaaaaaaa', current), true)
  assert.equal(isNewer('v2027.1.1-r1.aaaaaaaaaa', current), true)
  assert.equal(isNewer(`v${current}`, current), false)
  assert.equal(isNewer('v2026.12.25-r280.78e9f4a1df', current), false)
  assert.equal(isNewer('v2025.12.31-r999.aaaaaaaaaa', current), false)
})

test('a copy run from source, or a tag that is no version, is never an update', () => {
  assert.equal(isNewer('v2026.12.25-r282.aaaaaaaaaa', '0.0.0'), false)
  assert.equal(isNewer('latest', current), false)
  assert.equal(isNewer(undefined, current), false)
})

test('the installer is told it is an update, or the taskbar pin is lost', () => {
  assert.ok(INSTALLER_ARGS.includes('--updated'))
})

test('the updater is packed into the app', () => {
  assert.ok(build.files.includes('updater.js'))
})
