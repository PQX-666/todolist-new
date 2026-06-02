import { Tray, Menu, app, BrowserWindow, nativeImage } from 'electron'

let tray: Tray | null = null

function createTrayIcon(): Electron.NativeImage {
  // Generate a 16x16 neon-cyan dot icon programmatically (no external file needed)
  const size = 16
  const canvas = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - size / 2 + 0.5
      const dy = y - size / 2 + 0.5
      const dist = Math.sqrt(dx * dx + dy * dy)
      const i = (y * size + x) * 4
      if (dist < 6) {
        canvas[i] = 0     // R
        canvas[i + 1] = 240 // G
        canvas[i + 2] = 255 // B
        canvas[i + 3] = dist < 4 ? 255 : Math.max(0, Math.round((6 - dist) / 2 * 255))
      } else {
        canvas[i + 3] = 0 // transparent
      }
    }
  }
  return nativeImage.createFromBuffer(canvas, { width: size, height: size })
}

export function createTray(mainWindow: BrowserWindow): void {
  const icon = createTrayIcon()
  tray = new Tray(icon)

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        mainWindow.show()
        mainWindow.focus()
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setToolTip('TodoList')
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    mainWindow.show()
    mainWindow.focus()
  })
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
