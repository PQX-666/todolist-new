import { create } from 'zustand'
import type { TimeLog } from '@/types'

interface TimeLogState {
  logs: TimeLog[]
  isLoading: boolean
  loadByDate: (date: string) => Promise<void>
  createLog: (data: Partial<TimeLog>) => Promise<void>
  updateLog: (id: string, data: Partial<TimeLog>) => Promise<void>
  deleteLog: (id: string) => Promise<void>
}

export const useTimeLogStore = create<TimeLogState>((set, get) => ({
  logs: [],
  isLoading: false,

  loadByDate: async (date) => {
    if (!window.api) return
    set({ isLoading: true })
    try {
      const logs = await window.api.timelog.getByDate(date)
      set({ logs, isLoading: false })
    } catch (err) {
      console.error('[TimeLogStore] loadByDate:', err)
      set({ isLoading: false })
    }
  },

  createLog: async (data) => {
    if (!window.api) return
    try {
      const log = await window.api.timelog.create(data)
      set({ logs: [log, ...get().logs].sort((a, b) => (a.start_hour ?? 0) - (b.start_hour ?? 0)) })
    } catch (err) {
      console.error('[TimeLogStore] createLog:', err)
    }
  },

  updateLog: async (id, data) => {
    if (!window.api) return
    try {
      const updated = await window.api.timelog.update(id, data)
      set({ logs: get().logs.map(l => l.id === id ? updated : l) })
    } catch (err) {
      console.error('[TimeLogStore] updateLog:', err)
    }
  },

  deleteLog: async (id) => {
    if (!window.api) return
    try {
      await window.api.timelog.delete(id)
      set({ logs: get().logs.filter(l => l.id !== id) })
    } catch (err) {
      console.error('[TimeLogStore] deleteLog:', err)
    }
  },
}))
