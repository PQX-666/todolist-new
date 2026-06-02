import { app, BrowserWindow, shell } from 'electron'
import path from 'path'
import { initDatabase, flushSave } from './database'
import { registerIpcHandlers } from './ipc-handlers'
import { createTray, destroyTray } from './tray'
import { registerShortcuts, unregisterShortcuts } from './shortcuts'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'TodoList',
    backgroundColor: '#08080f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  // 🖥️ 窗口标题（Windows 任务栏会用到）
  mainWindow.setTitle('TodoList')

  // VITE_DEV_SERVER_URL 由 vite-plugin-electron 在开发时注入
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    // 生产模式：直接加载 dist 文件，不尝试 localhost
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.on('close', (e) => {
    // Minimize to tray instead of closing
    if (mainWindow && !app.isQuitting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

// 让 Windows 任务栏正确识别应用，而不是显示为 Electron
if (process.platform === 'win32') {
  app.setAppUserModelId('com.todolist.app')
}

app.whenReady().then(async () => {
  await initDatabase()
  registerIpcHandlers()
  createWindow()
  createTray(mainWindow!)
  registerShortcuts(mainWindow!)

  if (process.platform === 'darwin') {
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  }
})

// @ts-ignore Add isQuitting to app
app.isQuitting = false

app.on('before-quit', () => {
  // @ts-ignore
  app.isQuitting = true
  flushSave()
  unregisterShortcuts()
  destroyTray()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
