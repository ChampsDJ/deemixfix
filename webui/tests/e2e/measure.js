// node tests/e2e/measure.js  -> how much work the page does for everyday things
const { chromium } = require('@playwright/test')
const { openApp } = require('./app')
const { queueItem } = require('./fixtures')

;(async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  const run = async (fn, opt) => {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
    const app = await openApp(page, opt)
    await page.waitForTimeout(600)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
    const out = await fn({ page, app, cdp, read })
    await page.close()
    return out
  }
  const ms = (a, b) => Object.fromEntries(['LayoutCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'].map(k => [k, k === 'LayoutCount' ? b[k] - a[k] : +((b[k] - a[k]) * 1000).toFixed(0) + ' ms']))
  const res = {}
  res['open 15 albums'] = await run(async ({ page, app, cdp, read }) => {
    const a = await read()
    for (let i = 1; i <= 15; i++) { await app.path(`/album/${i}`); await page.waitForTimeout(120) }
    const b = await read()
    await cdp.send('HeapProfiler.collectGarbage')
    const c = await read()
    return { ...ms(a, b), Nodes: c.Nodes, HeapMB: +(c.JSHeapUsedSize / 1e6).toFixed(1) }
  })
  res['open+close queue x5 on a 100-track chart'] = await run(async ({ page, app, read }) => {
    await app.path('/charts'); await page.waitForTimeout(800)
    const a = await read()
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Control+b'); await page.waitForTimeout(350) }
    return ms(a, await read())
  }, { storage: { chart: 'Worldwide' } })
  res['300 progress updates'] = await run(async ({ page, app, read }) => {
    // The old queue opens from storage, this one with its button
    if (await page.locator('#toggle_download_tab[aria-expanded=false]').count()) await page.locator('#toggle_download_tab').click()
    for (let i = 0; i < 20; i++) app.push('addedToQueue', queueItem('q' + i))
    for (let i = 0; i < 20; i++) app.push('startDownload', 'q' + i)
    await page.waitForTimeout(3800)
    const a = await read()
    for (let i = 0; i < 300; i++) app.push('updateQueue', { uuid: 'q' + (i % 20), progress: i / 3 })
    await page.waitForTimeout(1200)
    return ms(a, await read())
  }, { storage: { downloadTabOpen: 'true' } })
  res['tick one box in a 1000-track playlist'] = await run(async ({ page, app, read }) => {
    await app.path('/playlist/5'); await page.locator('tbody tr').nth(999).waitFor({ state: 'attached' }); await page.waitForTimeout(500)
    const a = await read()
    for (let i = 0; i < 5; i++) { await page.locator('tbody input[type=checkbox]').nth(i).click(); await page.waitForTimeout(100) }
    return ms(a, await read())
  }, { overrides: { getTracklist: q => require('./fixtures').playlist(5, 1000) } })
  res['covers fetched on Home'] = await run(async ({ app }) => new Set(app.images).size, { overrides: { getHome: () => { const f = require('./fixtures'); return { playlists: { data: Array.from({ length: 50 }, (_, i) => f.playlist(i + 1, 5)) }, albums: { data: Array.from({ length: 50 }, (_, i) => f.album(i + 100)) } } } } })
  console.log(JSON.stringify(res, null, 1))
  await browser.close()
})()
