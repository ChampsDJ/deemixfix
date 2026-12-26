// Updates from the releases of a private GitHub repo.
// It goes through the GitHub CLI and the sign-in that already is on this computer, so the app holds no token.
const { execFile } = require('child_process')
const { createHash } = require('crypto')
const fs = require('fs')
const path = require('path')
const { promisify } = require('util')

const run = promisify(execFile)

const REPO = 'ChampsDJ/deemixfix'
const INSTALLER = 'deemix-gui_setup.exe'

function parseVersion (version) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)-r(\d+)\./.exec(version || '')
  return match ? match.slice(1).map(Number) : null
}

function isNewer (candidate, current) {
  const [a, b] = [parseVersion(candidate), parseVersion(current)]
  // A copy run from source has no version, so there is nothing to compare
  if (!a || !b) return false
  const i = a.findIndex((n, i) => n !== b[i])
  return i !== -1 && a[i] > b[i]
}

function ghPath () {
  const installed = path.join(process.env.ProgramFiles || '', 'GitHub CLI', 'gh.exe')
  return fs.existsSync(installed) ? installed : 'gh'
}

async function gh (...args) {
  try {
    const { stdout } = await run(ghPath(), args, { windowsHide: true, maxBuffer: 1e7 })
    return stdout
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('The GitHub CLI (gh) is not installed.')
    const message = String(error.stderr || error.message).trim()
    if (/auth login|HTTP 401/.test(message)) throw new Error('The GitHub CLI is not signed in. Run "gh auth login" in a terminal.')
    throw new Error(message)
  }
}

async function getLatest () {
  const release = JSON.parse(await gh('api', `repos/${REPO}/releases/latest`))
  const asset = release.assets.find(({ name }) => name === INSTALLER)
  return { tag: release.tag_name, version: release.tag_name.replace(/^v/, ''), asset }
}

function hashFile (file) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    fs.createReadStream(file).on('error', reject).on('data', d => hash.update(d)).on('end', () => resolve(`sha256:${hash.digest('hex')}`))
  })
}

async function download ({ tag, asset }, folder, onProgress = () => {}) {
  if (!asset) throw new Error(`Release ${tag} has no ${INSTALLER}.`)
  if (!asset.digest) throw new Error(`Release ${tag} has no checksum for ${INSTALLER}.`)

  fs.rmSync(folder, { recursive: true, force: true })
  fs.mkdirSync(folder, { recursive: true })
  const file = path.join(folder, INSTALLER)

  // gh reports no progress to a program, but the file grows as it goes
  const timer = setInterval(() => {
    fs.stat(file, (error, stats) => { if (!error) onProgress(Math.min(99, Math.floor(stats.size / asset.size * 100))) })
  }, 250)
  try {
    await gh('release', 'download', tag, '-R', REPO, '-p', INSTALLER, '-D', folder)
  } finally {
    clearInterval(timer)
  }

  if (await hashFile(file) !== asset.digest) {
    fs.rmSync(file, { force: true })
    throw new Error('The downloaded update is damaged. Try again.')
  }
  onProgress(100)
  return file
}

// --updated makes the installer keep the shortcuts. Without it they are removed and made anew,
// and Windows drops the taskbar pin along with the old ones.
const INSTALLER_ARGS = ['/S', '--updated', '--force-run']

// Resolves once Windows has started the installer, and rejects if its permission question got a no
async function launchInstaller (file) {
  const command = `Start-Process -FilePath $env:DEEMIX_INSTALLER -ArgumentList ${INSTALLER_ARGS.map(a => `'${a}'`).join(',')} -Verb RunAs -ErrorAction Stop`
  const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  try {
    await run(powershell, ['-NoProfile', '-NonInteractive', '-Command', command], { windowsHide: true, env: { ...process.env, DEEMIX_INSTALLER: file } })
  } catch (error) {
    throw new Error('The installer did not start. Windows needs your permission for it.')
  }
}

module.exports = { parseVersion, isNewer, getLatest, download, launchInstaller, INSTALLER_ARGS }
