const { app, BrowserWindow, ipcMain, shell, dialog, Menu, MenuItem } = require('electron')
const contextMenu = require('electron-context-menu')
const WindowStateManager = require('electron-window-state-manager')
const path = require('path')
const os = require('os')
const yargs = require('yargs/yargs')
const { hideBin } = require('yargs/helpers')
const argv = yargs(hideBin(process.argv)).options({
  port: { type: 'string', default: '6595' },
  host: { type: 'string', default: '127.0.0.1' },
  dev: { type: 'boolean', default: false }
}).argv
const updater = require('./updater')
const { version } = require('./package.json')
const { DeemixServer } = require('./server/dist/app.js')

const PORT = process.env.DEEMIX_SERVER_PORT || argv.port
process.env.DEEMIX_SERVER_PORT = PORT
process.env.DEEMIX_HOST = argv.host

const server = new DeemixServer(argv.host, PORT, '/', false)
server.init()

let win
const windowState = new WindowStateManager('mainWindow', {
  defaultWidth: 800,
  defaultHeight: 600
})

function createWindow () {
  win = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    useContentSize: true,
    autoHideMenuBar: true,
    icon: path.join(__dirname, os.platform() === 'win32' ? 'build/icon.ico' : 'build/64x64.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  })

  win.setMenu(null)

  if (argv.dev) {
    const menu = new Menu()
    menu.append(new MenuItem({
      label: 'DevTools',
      submenu: [
        { role: 'reload', accelerator: 'f5', click: () => { win.reload() } },
        { role: 'devtools', accelerator: 'f12', click: () => { win.webContents.toggleDevTools() } }
      ]
    }))
    Menu.setApplicationMenu(menu)
  }

  // Open links in external browser
  win.webContents.on('new-window', function (e, url) {
    e.preventDefault()
    shell.openExternal(url)
  })

  win.loadURL(`http://${argv.host}:${PORT}`)

  if (windowState.maximized) {
    win.maximize()
  }

  win.on('close', (event) => {
    windowState.saveState(win)
    if (server.deemixApp.getSettings().settings.clearQueueOnExit) {
      server.deemixApp.cancelAllDownloads()
    }
  })
}

app.whenReady().then(() => {
  createWindow()
  contextMenu({
    showLookUpSelection: false,
    showSearchWithGoogle: false,
    showInspectElement: false
  })

  // Only one istance per time
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Only the installed Windows app can replace itself
const canInstallUpdates = app.isPackaged && process.platform === 'win32' && !process.env.PORTABLE_EXECUTABLE_FILE
let isInstallingUpdate = false

// Errors go back as text: Electron would wrap a thrown one in its own wording
ipcMain.handle('checkForUpdates', async () => {
  try {
    const latest = await updater.getLatest()
    return { latestCommit: latest.version, updateAvailable: updater.isNewer(latest.version, version), canInstall: canInstallUpdates }
  } catch (error) {
    return { error: error.message }
  }
})

ipcMain.handle('installUpdate', async () => {
  if (!canInstallUpdates || isInstallingUpdate) return {}
  isInstallingUpdate = true
  try {
    const latest = await updater.getLatest()
    if (!updater.isNewer(latest.version, version)) return {}
    const file = await updater.download(latest, path.join(app.getPath('temp'), 'deemix-gui-update'), percent => {
      if (!win.isDestroyed()) win.webContents.send('updateProgress', percent)
    })
    await updater.launchInstaller(file)
    app.quit()
    return {}
  } catch (error) {
    return { error: error.message }
  } finally {
    isInstallingUpdate = false
  }
})

ipcMain.on('openDownloadsFolder', (event) => {
  const { downloadLocation } = server.deemixApp.getSettings().settings
  shell.openPath(downloadLocation)
})

ipcMain.on('selectDownloadFolder', async (event, downloadLocation) => {
  const path = await dialog.showOpenDialog(win, {
    defaultPath: downloadLocation,
    properties: ['openDirectory', 'createDirectory']
  })
  if (path.filePaths[0]) win.webContents.send('downloadFolderSelected', path.filePaths[0])
})
