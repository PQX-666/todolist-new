import { create } from 'zustand'
import type { ViewType } from '@/types'

interface UIState {
  currentView: ViewType
  isDarkMode: boolean
  isSidebarOpen: boolean
  searchQuery: string
  detailPanelOpen: boolean
  pomodoroOpen: boolean
  setView: (view: ViewType) => void
  toggleDarkMode: () => void
  setDarkMode: (dark: boolean) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setSearchQuery: (query: string) => void
  setDetailPanelOpen: (open: boolean) => void
  setPomodoroOpen: (open: boolean) => void
}

export const useUIStore = create<UIState>((set) => ({
  currentView: 'inbox',
  isDarkMode: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  isSidebarOpen: true,
  searchQuery: '',
  detailPanelOpen: false,
  pomodoroOpen: false,

  setView: (view) => set({ currentView: view, searchQuery: '' }),
  toggleDarkMode: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
  setDarkMode: (dark) => set({ isDarkMode: dark }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setDetailPanelOpen: (open) => set({ detailPanelOpen: open }),
  setPomodoroOpen: (open) => set({ pomodoroOpen: open }),
}))
