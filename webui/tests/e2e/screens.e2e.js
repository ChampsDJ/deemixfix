const { test, expect } = require('@playwright/test')
const { openApp } = require('./app')

const SCREENS = {
  home: ['/', 'Playlist 1'], search: ['/search?term=lane', 'Found track 1'], noResults: ['/search?term=nothing', ''], charts: ['/charts', ''],
  favorites: ['/favorites', 'Playlist 1'], analyzer: ['/link-analyzer', ''], settings: ['/settings', 'Test DJ'], about: ['/about', 'New look'],
  errors: ['/errors', ''], arl: ['/info-arl', ''], spotify: ['/info-spotify', ''], album: ['/album/1', 'Track 12'], playlist: ['/playlist/5', 'Track 100'], artist: ['/artist/7', 'Release 12']
}
const THEMES = ['dark', 'light', 'ocean', 'forest', 'cocoa', 'berry', 'sky', 'peach']

for (const [name, [url, text]] of Object.entries(SCREENS)) {
  test(`${name} fits every window size without errors`, async ({ page }) => {
    const app = await openApp(page, { url })
    if (text) await expect(page.locator('#content')).toContainText(text)
    for (const width of [800, 1100, 1280, 1800]) {
      await page.setViewportSize({ width, height: 600 })
      for (const open of [false, true]) {
        if (open) await page.locator('#toggle_download_tab').click()
        const over = await page.evaluate(() => {
          const c = document.querySelector('#content'); const right = c.getBoundingClientRect().left + c.clientWidth
          return [...c.querySelectorAll('*')].filter(e => e.offsetWidth && e.getBoundingClientRect().right > right + 1).map(e => e.outerHTML.slice(0, 90)).slice(0, 3)
        })
        expect(over, `${width}px, queue ${open ? 'open' : 'closed'}`).toEqual([])
        if (open) await page.locator('#toggle_download_tab').click()
      }
    }
    expect(app.errors).toEqual([])
  })
}

// WCAG contrast of every visible text against the color behind it
const lowContrast = () => {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgb = c => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const bad = new Set()
  for (const el of document.querySelectorAll('body *')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !el.offsetWidth || el.closest('option, .preview_controls') || getComputedStyle(el).visibility === 'hidden') continue
    let b = el
    while (b && rgb(getComputedStyle(b).backgroundColor)[3] < 255) b = b.parentElement
    const [x, y] = [lum(rgb(getComputedStyle(el).color).slice(0, 3)), lum(rgb(getComputedStyle(b || document.body).backgroundColor).slice(0, 3))].sort((p, q) => q - p)
    const ratio = (x + 0.05) / (y + 0.05)
    // Icons need 3, text 4.5
    if (ratio < (el.matches('.material-icons') ? 3 : 4.5)) bad.add(`${ratio.toFixed(1)} ${el.className || el.tagName} "${el.textContent.trim().slice(0, 25)}"`)
  }
  return [...bad]
}
for (const theme of THEMES) {
  test(`${theme} is readable everywhere`, async ({ page }) => {
    const app = await openApp(page, { storage: { selectedTheme: theme } })
    const { queueItem } = require('./fixtures')
    app.push('addedToQueue', queueItem('busy'))
    app.push('addedToQueue', queueItem('failed'))
    app.push('updateQueue', { uuid: 'failed', failed: true, data: { title: 'x', artist: 'y' }, error: 'Not found' })
    await page.locator('#toggle_download_tab').click()
    const found = {}
    for (const url of ['/', '/search?term=lane', '/charts', '/settings', '/album/1', '/artist/7', '/about']) {
      await app.path(url)
      await page.waitForTimeout(150)
      if (url === '/settings') {
        for (const b of await page.locator('.settings-nav button').all()) { await b.click(); Object.assign(found, Object.fromEntries((await page.evaluate(lowContrast)).map(k => [k, url]))) }
      }
      for (const k of await page.evaluate(lowContrast)) found[k] = url
    }
    expect(found).toEqual({})
  })
}

test('unknown and old themes still work, and a picked theme is remembered', async ({ page }) => {
  await openApp(page, { url: '/settings', storage: { selectedTheme: 'purple' } })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'berry')
  await page.getByRole('button', { name: 'Appearance' }).click()
  for (const theme of THEMES) {
    await page.locator(`[data-pick=${theme}]`).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(page.locator(`[data-pick=${theme}]`)).toHaveAttribute('aria-checked', 'true')
  }
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'peach')
})

test('the sidebar opens every page', async ({ page }) => {
  const app = await openApp(page)
  for (const name of ['search', 'charts', 'favorites', 'link analyzer', 'settings', 'info', 'home']) {
    await page.locator('#sidebar').getByRole('link', { name }).click()
    await expect(page.locator('#sidebar .active')).toHaveAttribute('aria-label', name)
  }
  expect(app.errors).toEqual([])
})

test('Favorites is only there when logged in', async ({ page }) => {
  await openApp(page, { storage: { arl: '' } })
  await expect(page.locator('#sidebar [aria-label=favorites]')).toBeHidden()
  await expect(page.locator('#content')).toContainText('log')
})
