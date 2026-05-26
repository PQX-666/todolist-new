import { create } from 'zustand'
import type { Task } from '@/types'

interface TaskState {
  tasks: Task[]
  subtasks: Record<string, Task[]>
  selectedTask: Task | null
  isLoading: boolean
  loadTasks: (view?: string, projectId?: string | null) => Promise<void>
  loadSubtasks: (parentId: string) => Promise<void>
  createTask: (data: Partial<Task>) => Promise<void>
  updateTask: (id: string, data: Partial<Task>) => Promise<void>
  toggleComplete: (id: string) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  reorderTasks: (ids: string[]) => Promise<void>
  searchTasks: (query: string) => Promise<void>
  filterTasks: (filters: Record<string, any>) => Promise<void>
  selectTask: (task: Task | null) => void
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  subtasks: {},
  selectedTask: null,
  isLoading: false,

  loadTasks: async (view, projectId) => {
    set({ isLoading: true })
    let tasks: Task[]
    if (projectId) {
      tasks = await window.api.tasks.getByProject(projectId)
    } else if (view && view !== 'inbox') {
      tasks = await window.api.tasks.getByView(view)
    } else {
      tasks = await window.api.tasks.getAll()
      tasks = tasks.filter(t => !t.is_completed)
    }
    set({ tasks, isLoading: false })
  },

  loadSubtasks: async (parentId) => {
    const subtasks = await window.api.tasks.getSubtasks(parentId)
    set({ subtasks: { ...get().subtasks, [parentId]: subtasks } })
  },

  createTask: async (data) => {
    const task = await window.api.tasks.create(data)
    if (!data.parent_id) {
      set({ tasks: [task, ...get().tasks] })
    } else {
      await get().loadSubtasks(data.parent_id)
    }
  },

  updateTask: async (id, data) => {
    const updated = await window.api.tasks.update(id, data)
    set({
      tasks: get().tasks.map(t => (t.id === id ? updated : t)),
      selectedTask: get().selectedTask?.id === id ? updated : get().selectedTask,
    })
  },

  toggleComplete: async (id) => {
    const updated = await window.api.tasks.toggleComplete(id)
    // If showing active tasks, remove completed
    const state = get()
    set({
      tasks: state.tasks.map(t => (t.id === id ? updated : t)),
      selectedTask: state.selectedTask?.id === id ? updated : state.selectedTask,
    })
  },

  deleteTask: async (id) => {
    await window.api.tasks.delete(id)
    const state = get()
    set({
      tasks: state.tasks.filter(t => t.id !== id),
      selectedTask: state.selectedTask?.id === id ? null : state.selectedTask,
    })
  },

  reorderTasks: async (ids) => {
    await window.api.tasks.reorder(ids)
  },

  searchTasks: async (query) => {
    if (!query.trim()) {
      get().loadTasks()
      return
    }
    const tasks = await window.api.tasks.search(query)
    set({ tasks })
  },

  filterTasks: async (filters) => {
    const tasks = await window.api.tasks.filter(filters)
    set({ tasks })
  },

  selectTask: (task) => set({ selectedTask: task }),
}))
