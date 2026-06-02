import { contextBridge, ipcRenderer } from 'electron'

const api = {
  projects: {
    getAll: () => ipcRenderer.invoke('projects:getAll'),
    create: (name: string, color: string, parentId?: string | null) => ipcRenderer.invoke('projects:create', name, color, parentId),
    update: (id: string, data: Record<string, any>) => ipcRenderer.invoke('projects:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('projects:delete', id),
    reorder: (ids: string[]) => ipcRenderer.invoke('projects:reorder', ids),
  },
  tasks: {
    getAll: () => ipcRenderer.invoke('tasks:getAll'),
    getByProject: (projectId: string) => ipcRenderer.invoke('tasks:getByProject', projectId),
    getByView: (view: string) => ipcRenderer.invoke('tasks:getByView', view),
    getSubtasks: (parentId: string) => ipcRenderer.invoke('tasks:getSubtasks', parentId),
    create: (data: Record<string, any>) => ipcRenderer.invoke('tasks:create', data),
    update: (id: string, data: Record<string, any>) => ipcRenderer.invoke('tasks:update', id, data),
    toggleComplete: (id: string) => ipcRenderer.invoke('tasks:toggleComplete', id),
    delete: (id: string) => ipcRenderer.invoke('tasks:delete', id),
    batchUpdate: (ids: string[], data: Record<string, any>) => ipcRenderer.invoke('tasks:batchUpdate', ids, data),
    batchDelete: (ids: string[]) => ipcRenderer.invoke('tasks:batchDelete', ids),
    reorder: (ids: string[]) => ipcRenderer.invoke('tasks:reorder', ids),
    getByDateRange: (from: string, to: string) => ipcRenderer.invoke('tasks:getByDateRange', from, to),
    search: (query: string) => ipcRenderer.invoke('tasks:search', query),
    filter: (filters: Record<string, any>) => ipcRenderer.invoke('tasks:filter', filters),
    getStats: () => ipcRenderer.invoke('tasks:getStats'),
  },
  tags: {
    getAll: () => ipcRenderer.invoke('tags:getAll'),
    create: (name: string, color: string) => ipcRenderer.invoke('tags:create', name, color),
    delete: (id: string) => ipcRenderer.invoke('tags:delete', id),
    update: (id: string, data: Record<string, any>) => ipcRenderer.invoke('tags:update', id, data),
    getForTask: (taskId: string) => ipcRenderer.invoke('tags:getForTask', taskId),
    setForTask: (taskId: string, tagIds: string[]) => ipcRenderer.invoke('tags:setForTask', taskId, tagIds),
    getAllWithTaskCount: () => ipcRenderer.invoke('tags:getAllWithTaskCount'),
  },
  pomodoro: {
    getSessions: (date?: string) => ipcRenderer.invoke('pomodoro:getSessions', date),
    addSession: (taskId: string | null, durationMinutes: number) => ipcRenderer.invoke('pomodoro:addSession', taskId, durationMinutes),
    getTodayMinutes: () => ipcRenderer.invoke('pomodoro:getTodayMinutes'),
  },
  timelog: {
    getByDate: (date: string) => ipcRenderer.invoke('timelog:getByDate', date),
    create: (data: Record<string, any>) => ipcRenderer.invoke('timelog:create', data),
    update: (id: string, data: Record<string, any>) => ipcRenderer.invoke('timelog:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('timelog:delete', id),
  },
  board: {
    getStages: (projectId: string) => ipcRenderer.invoke('board:getStages', projectId),
    getTasksByStage: (projectId: string, stage: string) => ipcRenderer.invoke('board:getTasksByStage', projectId, stage),
    moveTask: (taskId: string, toStage: string) => ipcRenderer.invoke('board:moveTask', taskId, toStage),
    createStage: (projectId: string, name: string) => ipcRenderer.invoke('board:createStage', projectId, name),
    updateStage: (id: string, name: string) => ipcRenderer.invoke('board:updateStage', id, name),
    deleteStage: (id: string, projectId: string) => ipcRenderer.invoke('board:deleteStage', id, projectId),
    reorderStages: (ids: string[]) => ipcRenderer.invoke('board:reorderStages', ids),
  },
  smartlists: {
    getAll: () => ipcRenderer.invoke('smartlists:getAll'),
    create: (name: string, filtersJson: string, icon: string) => ipcRenderer.invoke('smartlists:create', name, filtersJson, icon),
    update: (id: string, data: Record<string, any>) => ipcRenderer.invoke('smartlists:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('smartlists:delete', id),
    reorder: (ids: string[]) => ipcRenderer.invoke('smartlists:reorder', ids),
  },
  data: {
    export: () => ipcRenderer.invoke('data:export'),
    import: (json: string) => ipcRenderer.invoke('data:import', json),
    createBackup: () => ipcRenderer.invoke('data:createBackup'),
  },
}

// Expose shortcut event listeners
const shortcutCallbacks: Record<string, (() => void)[]> = {}
ipcRenderer.on('shortcut:newTask', () => {
  shortcutCallbacks['shortcut:newTask']?.forEach(fn => fn())
})
ipcRenderer.on('shortcut:focusSearch', () => {
  shortcutCallbacks['shortcut:focusSearch']?.forEach(fn => fn())
})

contextBridge.exposeInMainWorld('api', Object.assign(api, {
  onShortcut: (channel: string, callback: () => void) => {
    if (!shortcutCallbacks[channel]) shortcutCallbacks[channel] = []
    shortcutCallbacks[channel].push(callback)
    return () => {
      shortcutCallbacks[channel] = shortcutCallbacks[channel].filter(f => f !== callback)
    }
  },
}))
export type ElectronApi = typeof api
