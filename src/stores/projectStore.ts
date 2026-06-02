import { create } from 'zustand'
import type { Project } from '@/types'

interface ProjectState {
  projects: Project[]
  selectedProjectId: string | null
  isLoading: boolean
  loadProjects: () => Promise<void>
  createProject: (name: string, color: string, parentId?: string | null) => Promise<void>
  updateProject: (id: string, data: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  selectProject: (id: string | null) => void
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  selectedProjectId: null,
  isLoading: false,

  loadProjects: async () => {
    if (!window.api) return
    set({ isLoading: true })
    try {
      const projects = await window.api.projects.getAll()
      set({ projects, isLoading: false })
    } catch (err) {
      console.error('[ProjectStore] loadProjects:', err)
      set({ isLoading: false })
    }
  },

  createProject: async (name, color, parentId?) => {
    if (!window.api) return
    try {
      const project = await window.api.projects.create(name, color, parentId)
      set({ projects: [...get().projects, project] })
    } catch (err) {
      console.error('[ProjectStore] createProject:', err)
    }
  },

  updateProject: async (id, data) => {
    if (!window.api) return
    try {
      const updated = await window.api.projects.update(id, data)
      set({ projects: get().projects.map(p => (p.id === id ? updated : p)) })
    } catch (err) {
      console.error('[ProjectStore] updateProject:', err)
    }
  },

  deleteProject: async (id) => {
    if (!window.api) return
    try {
      await window.api.projects.delete(id)
      const state = get()
      set({
        projects: state.projects.filter(p => p.id !== id),
        selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
      })
    } catch (err) {
      console.error('[ProjectStore] deleteProject:', err)
    }
  },

  selectProject: (id) => set({ selectedProjectId: id }),
}))
