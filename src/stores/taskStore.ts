import { create } from 'zustand'
import type { Task } from '@/types'
import { useUIStore } from './uiStore'

function api(): Window['api'] | null {
  return window.api ?? null
}

interface TaskState {
  tasks: Task[]
  subtasks: Record<string, Task[]>
  selectedTask: Task | null
  selectedTaskIds: Set<string>
  isLoading: boolean
  error: string | null
  deletedTask: { data: Partial<Task>; timer: ReturnType<typeof setTimeout> } | null
  lastToggled: { id: string; wasCompleted: number } | null
  loadTasks: (view?: string, projectId?: string | null) => Promise<void>
  loadSubtasks: (parentId: string) => Promise<void>
  createTask: (data: Partial<Task>) => Promise<Task | null>
  updateTask: (id: string, data: Partial<Task>) => Promise<void>
  batchUpdate: (ids: string[], data: Partial<Task>) => Promise<void>
  batchDelete: (ids: string[]) => Promise<void>
  toggleComplete: (id: string) => Promise<void>
  deleteTask: (id: string, showUndo?: boolean) => Promise<void>
  undoDelete: () => Promise<void>
  undoToggle: () => Promise<void>
  reorderTasks: (ids: string[]) => Promise<void>
  searchTasks: (query: string) => Promise<void>
  filterTasks: (filters: Record<string, any>) => Promise<void>
  selectTask: (task: Task | null) => void
  toggleSelectTaskId: (id: string) => void
  toggleRangeSelect: (id: string) => void
  clearSelection: () => void
  clearError: () => void
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  subtasks: {},
  selectedTask: null,
  selectedTaskIds: new Set<string>(),
  isLoading: false,
  error: null,
  deletedTask: null,
  lastToggled: null,

  loadTasks: async (view, projectId) => {
    if (!api()) return
    set({ isLoading: true })
    try {
      let tasks: Task[]
      if (projectId) {
        tasks = await api()!.tasks.getByProject(projectId)
      } else if (view && view !== 'inbox') {
        tasks = await api()!.tasks.getByView(view)
      } else {
        tasks = await api()!.tasks.getAll()
        tasks = tasks.filter(t => !t.is_completed)
      }
      set({ tasks, isLoading: false })
    } catch (err) {
      console.error('[TaskStore] loadTasks:', err)
      set({ error: '加载任务失败', isLoading: false })
    }
  },

  loadSubtasks: async (parentId) => {
    if (!api()) return
    try {
      const subtasks = await api()!.tasks.getSubtasks(parentId)
      set({ subtasks: { ...get().subtasks, [parentId]: subtasks } })
    } catch (err) { console.error('[TaskStore] loadSubtasks:', err) }
  },

  createTask: async (data) => {
    if (!api()) { set({ error: '应用未就绪，请稍后重试' }); return null }
    try {
      const task = await api()!.tasks.create(data)
      if (!data.parent_id) {
        set({ tasks: [task, ...get().tasks], error: null })
      } else {
        await get().loadSubtasks(data.parent_id)
      }
      return task
    } catch (err) {
      console.error('[TaskStore] createTask:', err)
      set({ error: '创建任务失败，请检查应用是否正常运行' })
      return null
    }
  },

  updateTask: async (id, data) => {
    if (!api()) return
    try {
      const updated = await api()!.tasks.update(id, data)
      const state = get()
      set({
        tasks: state.tasks.map(t => (t.id === id ? updated : t)),
        selectedTask: state.selectedTask?.id === id ? updated : state.selectedTask,
      })
    } catch (err) {
      console.error('[TaskStore] updateTask:', err)
      set({ error: '更新任务失败' })
    }
  },

  toggleComplete: async (id) => {
    if (!api()) return
    const task = get().tasks.find(t => t.id === id)
    if (!task) return
    try {
      const updated = await api()!.tasks.toggleComplete(id)
      set({ lastToggled: { id, wasCompleted: task.is_completed } })
      const state = get()
      set({
        tasks: state.tasks.map(t => (t.id === id ? updated : t)),
        selectedTask: state.selectedTask?.id === id ? updated : state.selectedTask,
      })
    } catch (err) { console.error('[TaskStore] toggleComplete:', err) }
  },

  undoToggle: async () => {
    const { lastToggled } = get()
    if (!lastToggled || !api()) return
    const { id, wasCompleted } = lastToggled
    set({ lastToggled: null })
    try {
      const restored = await api()!.tasks.update(id, { is_completed: wasCompleted })
      const state = get()
      set({
        tasks: state.tasks.map(t => (t.id === id ? restored : t)),
        selectedTask: state.selectedTask?.id === id ? restored : state.selectedTask,
      })
    } catch (err) { console.error('[TaskStore] undoToggle:', err) }
  },

  deleteTask: async (id, showUndo = true) => {
    if (!api()) return
    const task = get().tasks.find(t => t.id === id)
    if (!task) return
    try {
      await api()!.tasks.delete(id)
      const state = get()
      set({
        tasks: state.tasks.filter(t => t.id !== id),
        selectedTask: state.selectedTask?.id === id ? null : state.selectedTask,
      })
      if (showUndo) {
        const deletedData = { ...task }
        const timer = setTimeout(() => {
          set({ deletedTask: null })
        }, 5000)
        set({ deletedTask: { data: deletedData, timer } })
        const undo = () => {
          clearTimeout(timer)
          set({ deletedTask: null })
          get().createTask(deletedData)
        }
        useUIStore.getState().addToast('任务已删除', 'info', { label: '撤销', onClick: undo })
      }
    } catch (err) {
      console.error('[TaskStore] deleteTask:', err)
      set({ error: '删除任务失败' })
    }
  },

  undoDelete: async () => {
    const { deletedTask } = get()
    if (!deletedTask) return
    clearTimeout(deletedTask.timer)
    set({ deletedTask: null })
    await get().createTask(deletedTask.data)
  },

  reorderTasks: async (ids) => {
    if (!api()) return
    try { await api()!.tasks.reorder(ids) } catch (err) { console.error('[TaskStore] reorderTasks:', err) }
  },

  searchTasks: async (query) => {
    if (!api()) return
    if (!query.trim()) { get().loadTasks(); return }
    try {
      const tasks = await api()!.tasks.search(query)
      set({ tasks })
    } catch (err) { console.error('[TaskStore] searchTasks:', err) }
  },

  filterTasks: async (filters) => {
    if (!api()) return
    try {
      const tasks = await api()!.tasks.filter(filters)
      set({ tasks })
    } catch (err) { console.error('[TaskStore] filterTasks:', err) }
  },

  selectTask: (task) => set({ selectedTask: task }),
  toggleSelectTaskId: (id) => {
    const next = new Set(get().selectedTaskIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    set({ selectedTaskIds: next })
  },
  toggleRangeSelect: (id) => {
    const state = get()
    const next = new Set(state.selectedTaskIds)
    const idx = state.tasks.findIndex(t => t.id === id)
    if (idx < 0) return
    // Find last selected index
    let lastIdx = -1
    for (let i = 0; i < state.tasks.length; i++) {
      if (next.has(state.tasks[i].id)) lastIdx = i
    }
    if (lastIdx < 0) { next.add(id) }
    else {
      const [from, to] = lastIdx < idx ? [lastIdx, idx] : [idx, lastIdx]
      for (let i = from; i <= to; i++) next.add(state.tasks[i].id)
    }
    set({ selectedTaskIds: next })
  },
  clearSelection: () => set({ selectedTaskIds: new Set() }),
  batchUpdate: async (ids, data) => {
    if (!api()) return
    try {
      await api()!.tasks.batchUpdate(ids, data)
      const updated = get().tasks.map(t => ids.includes(t.id) ? { ...t, ...data } : t)
      set({ tasks: updated, selectedTaskIds: new Set() })
    } catch (err) {
      console.error('[TaskStore] batchUpdate:', err)
      set({ error: '批量更新失败' })
    }
  },
  batchDelete: async (ids) => {
    if (!api()) return
    try {
      await api()!.tasks.batchDelete(ids)
      set({ tasks: get().tasks.filter(t => !ids.includes(t.id)), selectedTaskIds: new Set() })
    } catch (err) {
      console.error('[TaskStore] batchDelete:', err)
      set({ error: '批量删除失败' })
    }
  },
  clearError: () => set({ error: null }),
}))
