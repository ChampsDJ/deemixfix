const { test, expect } = require('@playwright/test')
const { openApp } = require('./app')
const { queueItem } = require('./fixtures')

const isOpen = (page, open = true) => expect(page.locator('#toggle_download_tab')).toHaveAttribute('aria-expanded', String(open))
const panel = page => page.locator('#download_panel')
const paste = (page, text) => page.evaluate(t => { const d = new DataTransfer(); d.setData('Text', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true })) }, text)

test('starts closed, also after it was left open, and says there is nothing to do', async ({ page }) => {
  await openApp(page, { storage: { downloadTabOpen: 'true' } })
  await isOpen(page, false)
  await expect(panel(page)).toBeHidden()
  await page.locator('#toggle_download_tab').click()
  await expect(panel(page)).toContainText('Nothing to do!')
  await page.keyboard.press('Control+b')
  await isOpen(page, false)
})

test('downloads that were already waiting do not open it', async ({ page }) => {
  await openApp(page, { overrides: { getQueue: () => ({ queue: { a: { ...queueItem('a'), status: 'inQueue' } }, queueOrder: ['a'] }) } })
  await expect(page.locator('.queue-count')).toHaveText('1')
  await isOpen(page, false)
})

test('a pasted link opens it, and it stays open until closed', async ({ page }) => {
  const app = await openApp(page)
  await paste(page, 'https://www.deezer.com/album/9')
  await isOpen(page)
  await expect.poll(() => app.posts.filter(p => p.name === 'addToQueue').map(p => p.body.url)).toEqual(['https://www.deezer.com/album/9'])
  app.push('addedToQueue', queueItem('a'))
  app.push('startDownload', 'a')
  app.push('finishDownload', 'a')
  await expect(panel(page)).toContainText('Nothing to do!')
  await expect(panel(page)).toContainText('Queue a')
  await app.path('/charts')
  await isOpen(page)
  await page.locator('#toggle_download_tab').click()
  await isOpen(page, false)
})

test('a link typed in the search box opens it; words search instead', async ({ page }) => {
  const app = await openApp(page)
  await page.locator('#searchbar').fill('lane 8')
  await page.locator('#searchbar').press('Enter')
  await expect(page.locator('#content')).toContainText('Found track 1')
  await isOpen(page, false)
  await page.locator('#searchbar').fill('https://open.spotify.com/playlist/abc')
  await page.locator('#searchbar').press('Enter')
  await isOpen(page)
  expect(app.posts.filter(p => p.name === 'addToQueue').length).toBe(1)
})

for (const [name, url, button] of [
  ['a cover', '/', '.release .download_overlay'], ['a found track', '/search?term=x', '.row-download'], ['the top result', '/search?term=x', '.top-result .download_overlay'],
  ['a chart track', '/charts', '.row-download'], ['a favorite', '/favorites', '.release .download_overlay'], ['an artist', '/artist/7', '.fab--big'],
  ['a release', '/artist/7', '.row-download'], ['a whole album', '/album/1', 'footer .btn:not(.btn-primary)']]) {
  test(`the download button of ${name} opens it`, async ({ page }) => {
    const app = await openApp(page, { url, storage: url === '/charts' ? { chart: 'Worldwide' } : {} })
    await page.locator('#content').locator(button).first().click()
    await isOpen(page)
    const sent = app.posts.filter(p => p.name === 'addToQueue')
    expect(sent.length).toBe(1)
    expect(sent[0].body.url).toContain('https://www.deezer.com/')
    expect(app.errors).toEqual([])
  })
}

test('ticked tracks are the ones that get downloaded', async ({ page }) => {
  const app = await openApp(page, { url: '/album/1' })
  await page.locator('tbody input').nth(1).check()
  await page.locator('tbody input').nth(3).check()
  await page.locator('#content footer .btn-primary').click()
  await isOpen(page)
  expect(app.posts.find(p => p.name === 'addToQueue').body.url).toBe('https://www.deezer.com/track/1002;https://www.deezer.com/track/1004')
})

test('shows progress, failures, retry, cancel and clear', async ({ page }) => {
  const app = await openApp(page)
  await page.locator('#toggle_download_tab').click()
  for (const id of ['a', 'b', 'c']) app.push('addedToQueue', queueItem(id))
  const item = id => page.locator('.download-object', { hasText: `Queue ${id}` })
  await expect(item('b')).toContainText('Waiting')
  app.push('startDownload', 'a')
  app.push('updateQueue', { uuid: 'a', downloaded: true })
  app.push('updateQueue', { uuid: 'a', progress: 50 })
  await expect(item('a')).toContainText('1/10')
  await expect(item('a').locator('.progress > div')).toHaveAttribute('style', /scaleX\(0\.5\)/)
  app.push('updateQueue', { uuid: 'a', failed: true, data: { title: 'Lost', artist: 'Mossy' }, error: 'Not found' })
  app.push('finishDownload', 'a')
  await item('a').getByText('1 failed').click()
  await expect(page.locator('#content')).toContainText('Lost')
  await item('a').getByRole('button', { name: 'Try again' }).click()
  await expect.poll(() => app.posts.filter(p => p.name === 'retryDownload').map(p => p.body.uuid)).toEqual(['a'])
  await item('b').getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(() => app.sent).toContainEqual({ key: 'removeFromQueue', data: 'b' })
  await page.locator('#clean_queue').click()
  await page.locator('#cancel_queue').click()
  await expect.poll(() => app.sent.map(m => m.key)).toEqual(expect.arrayContaining(['removeFinishedDownloads', 'cancelAllDownloads']))
  expect(app.errors).toEqual([])
})

test('makes room beside a wide page and covers a narrow one', async ({ page }) => {
  await openApp(page)
  const width = () => page.locator('#content').evaluate(e => e.clientWidth)
  const before = await width()
  await page.locator('#toggle_download_tab').click()
  expect(before - await width()).toBe(360)
  await page.setViewportSize({ width: 900, height: 600 })
  expect(await width()).toBeGreaterThan(750)
})

test('can be dragged wider, and remembers it', async ({ page }) => {
  await openApp(page)
  await page.locator('#toggle_download_tab').click()
  await page.waitForTimeout(300)
  await page.mouse.move(1280 - 358, 200)
  await page.mouse.down()
  await page.mouse.move(1280 - 450, 200, { steps: 4 })
  await page.mouse.up()
  expect(Math.abs((await panel(page).boundingBox()).width - 450)).toBeLessThan(6)
  await page.reload()
  await page.locator('#toggle_download_tab').click()
  expect(Math.abs((await panel(page).boundingBox()).width - 450)).toBeLessThan(6)
})

test('slim entries hide the cover, quality tags show the bitrate', async ({ page }) => {
  const app = await openApp(page, { url: '/settings' })
  await page.getByRole('button', { name: 'Appearance' }).click()
  await page.locator('section:visible label', { hasText: 'quality tag' }).locator('input').check()
  app.push('addedToQueue', queueItem('a'))
  await page.locator('#toggle_download_tab').click()
  await expect(panel(page).locator('.tag')).toHaveText('320')
  await expect(panel(page).locator('img')).toBeVisible()
  await page.locator('section:visible label', { hasText: 'Slim download' }).locator('input').check()
  await expect(panel(page).locator('img')).toBeHidden()
  await expect(panel(page)).toContainText('Queue a')
})

test('the queue buttons are always at the top', async ({ page }) => {
  const app = await openApp(page, { storage: { downloadTabWidth: '300' } })
  await page.locator('#toggle_download_tab').click()
  await page.waitForTimeout(300)
  const atTop = async () => {
    for (const id of ['clean_queue', 'cancel_queue']) {
      const box = await page.locator(`#${id}`).boundingBox()
      expect(box.y + box.height).toBeLessThan(170)
      expect(box.x + box.width).toBeLessThanOrEqual(1280)
    }
  }
  await atTop()
  await expect(page.locator('#clean_queue')).toBeDisabled()
  for (let i = 0; i < 30; i++) app.push('addedToQueue', queueItem('n' + i))
  await expect(page.locator('#cancel_queue')).toBeEnabled()
  await atTop()
})
