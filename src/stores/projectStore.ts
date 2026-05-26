import { create } from 'zustand'
import type { Project } from '@/types'

interface ProjectState {
  projects: Project[]
  selectedProjectId: string | null
  isLoading: boolean
  loadProjects: () => Promise<void>
  createProject: (name: string, color: string) => Promise<void>
  updateProject: (id: string, data: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  selectProject: (id: string | null) => void
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  selectedProjectId: null,
  isLoading: false,

  loadProjects: async () => {
    set({ isLoading: true })
    const projects = await window.api.projects.getAll()
    set({ projects, isLoading: false })
  },

  createProject: async (name, color) => {
    const project = await window.api.projects.create(name, color)
    set({ projects: [...get().projects, project] })
  },

  updateProject: async (id, data) => {
    const updated = await window.api.projects.update(id, data)
    set({ projects: get().projects.map(p => (p.id === id ? updated : p)) })
  },

  deleteProject: async (id) => {
    await window.api.projects.delete(id)
    const state = get()
    set({
      projects: state.projects.filter(p => p.id !== id),
      selectedProjectId: state.selectedProjectId === id ? null : state.selectedProjectId,
    })
  },

  selectProject: (id) => set({ selectedProjectId: id }),
}))
