// The Info page in the desktop app, with a stand-in for the part of the app that does the updating (updater.js)
const { test, expect } = require('@playwright/test')
const { openApp } = require('./app')

const NEW = '2026.12.31-r999.abcdef1234'
const withDesktopApp = (page, replies) => page.addInitScript(replies => {
  window.calls = []
  window.api = {
    send: () => {},
    receive: (channel, fn) => { if (channel === 'updateProgress') window.progress = fn },
    checkForUpdates: async () => { window.calls.push('check'); return replies.check },
    installUpdate: () => { window.calls.push('install'); return new Promise(resolve => { window.finish = resolve }) }
  }
}, replies)

test('an update is offered, shows its progress, and a failure can be tried again', async ({ page }) => {
  await withDesktopApp(page, { check: { latestCommit: NEW, updateAvailable: true, canInstall: true } })
  const app = await openApp(page, { url: '/about' })
  const status = page.locator('.update__status')
  await expect(status).toContainText(NEW)
  await expect(page.locator('#update-notification')).toBeVisible()
  const button = page.getByRole('button', { name: 'Update and restart' })
  const before = await button.boundingBox()
  await button.click()
  await expect(button).toBeDisabled()
  await page.evaluate(() => window.progress(42))
  await expect(status).toContainText('42%')
  expect(await button.boundingBox()).toEqual(before)
  await page.evaluate(() => window.progress(100))
  await expect(status).toContainText('Windows will ask')
  await page.evaluate(() => window.finish({ error: 'The installer did not start.' }))
  await expect(status).toHaveText('The installer did not start.')
  await expect(button).toBeEnabled()
  expect(app.errors).toEqual([])
})

test('no update, or no way to check, says so', async ({ page }) => {
  await withDesktopApp(page, { check: { latestCommit: 'test', updateAvailable: false, canInstall: true } })
  await openApp(page, { url: '/about' })
  await expect(page.locator('.update__status')).toHaveText('No updates found')
  await page.getByRole('button', { name: 'Check for updates' }).click()
  await expect.poll(() => page.evaluate(() => window.calls)).toEqual(['check', 'check'])
})

test('a problem with GitHub is explained', async ({ page }) => {
  await withDesktopApp(page, { check: { error: 'The GitHub CLI is not signed in.' } })
  await openApp(page, { url: '/about' })
  await expect(page.locator('.update__status')).toHaveText('The GitHub CLI is not signed in.')
})

test('in a browser there is no update button, and nobody asks for money', async ({ page }) => {
  await openApp(page, { url: '/about' })
  await expect(page.locator('#content')).toContainText('Changelog')
  await expect(page.locator('.update')).toHaveCount(0)
  await expect(page.locator('#content')).not.toContainText(/donat|revolut|2024|bug reports|contribut|telegram/i)
})
