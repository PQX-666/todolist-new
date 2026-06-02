import { create } from 'zustand'
import type { ViewType } from '@/types'

interface ToastAction {
  label: string
  onClick: () => void
}

interface Toast {
  id: number
  message: string
  type: 'error' | 'success' | 'info'
  action?: ToastAction
  exiting?: boolean
}

const TOAST_MAX = 5
const TOAST_DURATION = 3500
const TOAST_DURATION_ACTION = 5000
const TOAST_EXIT_MS = 300

interface UIState {
  currentView: ViewType
  isDarkMode: boolean
  isSidebarOpen: boolean
  searchQuery: string
  detailPanelOpen: boolean
  pomodoroOpen: boolean
  accentColor: string
  toasts: Toast[]
  setView: (view: ViewType) => void
  toggleDarkMode: () => void
  setDarkMode: (dark: boolean) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setSearchQuery: (query: string) => void
  setDetailPanelOpen: (open: boolean) => void
  setPomodoroOpen: (open: boolean) => void
  setAccentColor: (color: string) => void
  addToast: (message: string, type?: 'error' | 'success' | 'info', action?: ToastAction) => void
  removeToast: (id: number) => void
}

let toastId = 0

export const useUIStore = create<UIState>((set) => ({
  currentView: 'inbox',
  isDarkMode: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  isSidebarOpen: true,
  searchQuery: '',
  detailPanelOpen: false,
  pomodoroOpen: false,
  accentColor: '#6366f1',
  toasts: [],

  setView: (view) => set({ currentView: view, searchQuery: '' }),
  toggleDarkMode: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
  setDarkMode: (dark) => set({ isDarkMode: dark }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setDetailPanelOpen: (open) => set({ detailPanelOpen: open }),
  setPomodoroOpen: (open) => set({ pomodoroOpen: open }),
  setAccentColor: (color) => {
    set({ accentColor: color })
    document.documentElement.style.setProperty('--accent', color)
    document.documentElement.style.setProperty('--accent-light', color + '18')
    document.documentElement.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${color}, ${color}c0)`)
    localStorage.setItem('accentColor', color)
  },

  addToast: (message, type = 'info', action) => {
    const id = ++toastId
    set((s) => {
      let toasts = [...s.toasts, { id, message, type, action }]
      // Keep max 5, remove oldest
      if (toasts.length > TOAST_MAX) {
        toasts = toasts.slice(1)
      }
      return { toasts }
    })
    const duration = action ? TOAST_DURATION_ACTION : TOAST_DURATION
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.map(t => t.id === id ? { ...t, exiting: true } : t) }))
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter(t => t.id !== id) }))
      }, TOAST_EXIT_MS)
    }, duration)
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.map(t => t.id === id ? { ...t, exiting: true } : t) }))
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter(t => t.id !== id) }))
    }, TOAST_EXIT_MS)
  },
}))
