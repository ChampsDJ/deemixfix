// Opens the built page (public/) with a fake server behind it.
const fs = require('fs')
const path = require('path')
const { api, user } = require('./fixtures')

const PUBLIC = process.env.DEEMIX_PUBLIC || path.join(__dirname, '../../public')
const ORIGIN = 'http://deemix.test'
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.png': 'image/png' }
const COLORS = ['#e0588f', '#5aaed0', '#e0b94f', '#63bf8f', '#e38a5b', '#8d99ae']
const cover = id => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="250" height="250"><path fill="#26303d" d="M0 0h10v10H0z"/><circle cx="5" cy="5" r="3.4" fill="${COLORS[id % 6]}"/><circle cx="5" cy="5" r="1.2" fill="#fff"/></svg>`

async function openApp (page, { url = '/', storage = {}, overrides = {} } = {}) {
  const app = { posts: [], sent: [], images: [], errors: [], socket: null }
  page.on('pageerror', e => app.errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') app.errors.push(m.text()) })

  await page.routeWebSocket(/deemix\.test/, ws => {
    app.socket = ws
    ws.onMessage(m => app.sent.push(JSON.parse(m)))
  })
  await page.route('**/*', route => {
    const u = new URL(route.request().url())
    if (u.origin !== ORIGIN) {
      app.images.push(u.href)
      if (u.pathname.endsWith('.mp3')) return route.fulfill({ status: 204 })
      return route.fulfill({ contentType: 'image/svg+xml', body: cover(parseInt(u.pathname.slice(1)) || 0) })
    }
    if (u.pathname.startsWith('/api/')) {
      const name = u.pathname.slice(5)
      if (route.request().method() === 'POST') {
        app.posts.push({ name, body: route.request().postDataJSON() })
        return route.fulfill({ json: name === 'loginArl' ? { status: 1, user, arl: 'x', childs: [], currentChild: 0 } : name === 'logout' ? { logged_out: true } : {} })
      }
      const make = overrides[name] || api[name]
      return make ? route.fulfill({ json: make(u.searchParams) }) : route.fulfill({ status: 404, json: {} })
    }
    const file = path.join(PUBLIC, u.pathname)
    if (path.extname(file) && fs.existsSync(file)) return route.fulfill({ contentType: TYPES[path.extname(file)], body: fs.readFileSync(file) })
    return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(PUBLIC, 'index.ejs'), 'utf8').replace('<%= locationBase %>', '/').replace('<head>', '<head><base href="/">') })
  })
  await page.addInitScript(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, s[k]) } }, { arl: 'x', ...storage })
  await page.goto(ORIGIN + url)
  await page.locator('#content').waitFor()
  await page.waitForLoadState('load')
  app.push = (key, data) => app.socket.send(JSON.stringify({ key, data }))
  app.path = p => page.evaluate(x => document.querySelector('#app').__vue__.$router.push(x).then(() => {}, () => {}), p)
  return app
}

module.exports = { openApp }
