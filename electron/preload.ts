import { contextBridge, ipcRenderer } from 'electron'

const api = {
  projects: {
    getAll: () => ipcRenderer.invoke('projects:getAll'),
    create: (name: string, color: string) => ipcRenderer.invoke('projects:create', name, color),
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
    reorder: (ids: string[]) => ipcRenderer.invoke('tasks:reorder', ids),
    search: (query: string) => ipcRenderer.invoke('tasks:search', query),
    filter: (filters: Record<string, any>) => ipcRenderer.invoke('tasks:filter', filters),
    getStats: () => ipcRenderer.invoke('tasks:getStats'),
  },
  tags: {
    getAll: () => ipcRenderer.invoke('tags:getAll'),
    create: (name: string, color: string) => ipcRenderer.invoke('tags:create', name, color),
    delete: (id: string) => ipcRenderer.invoke('tags:delete', id),
    getForTask: (taskId: string) => ipcRenderer.invoke('tags:getForTask', taskId),
    setForTask: (taskId: string, tagIds: string[]) => ipcRenderer.invoke('tags:setForTask', taskId, tagIds),
    getAllWithTaskCount: () => ipcRenderer.invoke('tags:getAllWithTaskCount'),
  },
  pomodoro: {
    getSessions: (date?: string) => ipcRenderer.invoke('pomodoro:getSessions', date),
    addSession: (taskId: string | null, durationMinutes: number) => ipcRenderer.invoke('pomodoro:addSession', taskId, durationMinutes),
    getTodayMinutes: () => ipcRenderer.invoke('pomodoro:getTodayMinutes'),
  },
}

contextBridge.exposeInMainWorld('api', api)
export type ElectronApi = typeof api
