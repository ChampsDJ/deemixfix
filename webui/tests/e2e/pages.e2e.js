const { test, expect } = require('@playwright/test')
const { openApp } = require('./app')
const { settings } = require('./fixtures')

test('every setting has a control and is saved unchanged', async ({ page }) => {
  const app = await openApp(page, { url: '/settings' })
  await expect(page.locator('#content')).toContainText('Test DJ')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => app.sent.filter(m => m.key === 'saveSettings').length).toBe(1)
  expect(app.sent.find(m => m.key === 'saveSettings').data.settings).toEqual(settings)
  expect(app.errors).toEqual([])
})

test('settings show one group at a time, and edits survive leaving the page', async ({ page }) => {
  const app = await openApp(page, { url: '/settings' })
  const nav = page.locator('.settings-nav button')
  await expect(nav).toHaveCount(9)
  for (let i = 0; i < 9; i++) {
    await nav.nth(i).click()
    await expect(page.locator('.settings-sections > section:visible')).toHaveCount(1)
    expect(await page.locator('.settings-sections > section:visible').innerText()).not.toMatch(/settings\.\w+\.|globals\./)
  }
  await nav.filter({ hasText: 'Folders' }).click()
  await page.locator('section:visible input[type=text]').first().fill('E:\\Elsewhere')
  await app.path('/')
  await app.path('/settings')
  await expect(page.locator('section:visible input[type=text]').first()).toHaveValue('E:\\Elsewhere')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => app.sent.filter(m => m.key === 'saveSettings').length).toBe(1)
  expect(app.sent.find(m => m.key === 'saveSettings').data.settings.downloadLocation).toBe('E:\\Elsewhere')
})

test('layout options and language work', async ({ page }) => {
  await openApp(page, { url: '/settings' })
  await page.getByRole('button', { name: 'Appearance' }).click()
  const box = text => page.locator('section:visible label', { hasText: text }).locator('input')
  await box(/slim sidebar/i).check()
  expect((await page.locator('#sidebar').boundingBox()).width).toBe(56)
  await box(/search button/i).check()
  await expect(page.locator('.searchButton')).toBeVisible()
  await page.locator('#language').selectOption('it')
  await expect(page.locator('#content')).toContainText('Impostazioni')
  await page.reload()
  await expect(page.locator('#content')).toContainText('Impostazioni')
})

test('logging out shows the login box', async ({ page }) => {
  await openApp(page, { url: '/settings' })
  await page.getByRole('button', { name: 'Logout' }).click()
  await expect(page.locator('#login_input_arl')).toBeVisible()
})

test('search tabs, See all and endless scrolling', async ({ page }) => {
  const app = await openApp(page, { url: '/search?term=lane' })
  await page.getByRole('button', { name: 'See all' }).first().click()
  await expect(page.locator('#content')).toContainText('Result 30')
  await page.locator('#content').evaluate(e => e.scrollTo(0, e.scrollHeight))
  await expect(page.locator('#content')).toContainText('Result 60')
  for (const [tab, text] of [['Albums', 'Album 30'], ['Artists', 'Velvet Comet'], ['Playlists', 'Playlist 30']]) {
    await page.locator('.section-tabs__tab', { hasText: tab }).click()
    await expect(page.locator('#content')).toContainText(text)
  }
  expect(app.errors).toEqual([])
})

test('an opened album does not change the ones opened before it', async ({ page }) => {
  const app = await openApp(page, { url: '/album/1' })
  await expect(page.locator('h1')).toContainText('Album 1')
  for (const id of [2, 3]) { await app.path(`/album/${id}`); await expect(page.locator('h1')).toContainText(`Album ${id}`) }
  await page.locator('.back-button').click()
  await expect(page.locator('h1')).toContainText('Album 2')
  await page.locator('.back-button').click()
  await expect(page.locator('h1')).toContainText('Album 1')
})

test('artist releases sort, and open', async ({ page }) => {
  await openApp(page, { url: '/artist/7' })
  await expect(page.locator('tbody tr').first()).toContainText('Release 12')
  await page.locator('th', { hasText: 'Release Date' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('Release 1')
  await page.locator('.release-title').first().click()
  await expect(page).toHaveURL(/\/album\/\d+/)
})

test('charts: pick a country and go back', async ({ page }) => {
  await openApp(page, { url: '/charts' })
  await page.locator('.release[aria-label="Country 3"]').click()
  await expect(page.locator('tbody tr')).toHaveCount(100)
  await page.locator('.chart-actions .btn').first().click()
  await expect(page.locator('.release')).toHaveCount(30)
})

test('the buttons under a long list hide the rows they lie over', async ({ page }) => {
  await openApp(page, { url: '/playlist/5' })
  await expect(page.locator('tbody tr')).toHaveCount(100)
  const gap = await page.evaluate(() => document.querySelector('#content').getBoundingClientRect().bottom - document.querySelector('#content footer').getBoundingClientRect().bottom)
  expect(Math.abs(gap)).toBeLessThan(1.5)
})

test('covers further down load when you scroll to them', async ({ page }) => {
  const { album, playlist } = require('./fixtures')
  const fifty = make => ({ data: Array.from({ length: 50 }, (_, i) => make(i)) })
  const app = await openApp(page, { overrides: { getHome: () => ({ playlists: fifty(i => playlist(i + 1, 2)), albums: fifty(i => album(i + 100)) }) } })
  await expect(page.locator('.release')).toHaveCount(100)
  await page.waitForTimeout(400)
  const last = () => app.images.some(u => u.includes('/149.svg'))
  expect(last()).toBe(false)
  await page.locator('#content').evaluate(e => e.scrollTo(0, e.scrollHeight))
  await expect.poll(last).toBe(true)
})

test('right click: picking a quality downloads in that quality', async ({ page }) => {
  const app = await openApp(page)
  await page.locator('.release .download_overlay').first().click({ button: 'right' })
  await expect(page.locator('.context-menu')).toBeVisible()
  await page.locator('.context-menu .menu-option', { hasText: 'FLAC' }).click()
  await expect(page.locator('.context-menu')).toBeHidden()
  await expect.poll(() => app.posts.filter(p => p.name === 'addToQueue').map(p => p.body.bitrate)).toEqual([9])
  await expect(page.locator('#toggle_download_tab')).toHaveAttribute('aria-expanded', 'true')
})

test('a message appears beside the sidebar, not under it', async ({ page }) => {
  const app = await openApp(page)
  app.push('addedToQueue', require('./fixtures').queueItem('a'))
  await expect(page.locator('.toastify').first()).toBeVisible()
  await page.waitForTimeout(500)
  expect((await page.locator('.toastify').first().boundingBox()).x).toBeGreaterThanOrEqual(88)
})
