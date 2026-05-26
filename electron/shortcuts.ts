import { globalShortcut, BrowserWindow } from 'electron'

export function registerShortcuts(mainWindow: BrowserWindow): void {
  globalShortcut.register('CommandOrControl+N', () => {
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send('shortcut:newTask')
  })

  globalShortcut.register('CommandOrControl+Shift+F', () => {
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send('shortcut:focusSearch')
  })
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll()
}
