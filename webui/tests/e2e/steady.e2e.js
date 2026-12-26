// Things that should stay where they are while you click around.
const { test, expect } = require('@playwright/test')
const { openApp } = require('./app')
const { queueItem } = require('./fixtures')

const box = (page, selector) => page.locator(selector).first().evaluate(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width].map(n => Math.round(n * 10) / 10) })
const scroll = (page, y) => page.locator('#content').evaluate((e, y) => { e.scrollTo(0, y); return e.scrollTop }, y)

for (const height of [600, 820]) {
  test(`the settings menu and header never move (${height}px high)`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height })
    await openApp(page, { url: '/settings' })
    await expect(page.locator('#content')).toContainText('Test DJ')
    const places = async () => [await box(page, '.settings-nav'), await box(page, '.settings-header')]
    const start = await places()
    for (const button of await page.locator('.settings-nav button').all()) {
      await button.click()
      expect(await page.locator('#content').evaluate(e => e.scrollTop)).toBe(0)
      expect(await places()).toEqual(start)
      await scroll(page, 300)
      expect(await places()).toEqual(start)
    }
  })
}

test('the volume slider keeps its length', async ({ page }) => {
  await openApp(page, { url: '/settings' })
  await page.locator('.settings-nav button').last().click()
  const slider = page.locator('.volume input')
  const widths = new Set()
  for (const value of ['5', '50', '100']) {
    await slider.fill(value)
    await expect(page.locator('.volume__value')).toHaveText(`${value}%`)
    widths.add((await box(page, '.volume input'))[2])
  }
  expect(widths.size).toBe(1)
})

test('sorting an artist does not move the columns', async ({ page }) => {
  await openApp(page, { url: '/artist/7' })
  await expect(page.locator('tbody tr').first()).toContainText('Release 12')
  const columns = () => page.locator('th').evaluateAll(all => all.map(e => Math.round(e.getBoundingClientRect().x)))
  const start = await columns()
  for (const i of [0, 1, 1, 2]) {
    await page.locator('th').nth(i).click()
    expect(await columns()).toEqual(start)
  }
})

test('the queue does not move when the last download finishes, or when it gets a scrollbar', async ({ page }) => {
  const app = await openApp(page)
  await page.locator('#toggle_download_tab').click()
  app.push('addedToQueue', queueItem('a'))
  app.push('startDownload', 'a')
  await expect(page.locator('.download-object')).toHaveCount(1)
  await page.waitForTimeout(300)
  const start = await box(page, '.download-object')
  app.push('finishDownload', 'a')
  await expect(page.locator('.queue-idle')).toBeVisible()
  expect(await box(page, '.download-object')).toEqual(start)
  for (let i = 0; i < 20; i++) app.push('addedToQueue', queueItem('n' + i))
  await expect(page.locator('.download-object')).toHaveCount(21)
  expect(await box(page, '.download-object')).toEqual(start)
})

test('another search tab starts at the top', async ({ page }) => {
  await openApp(page, { url: '/search?term=lane' })
  await expect(page.locator('#content')).toContainText('Found track 1')
  expect(await scroll(page, 400)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'See all' }).last().click()
  await expect.poll(() => page.locator('#content').evaluate(e => e.scrollTop)).toBe(0)
})
