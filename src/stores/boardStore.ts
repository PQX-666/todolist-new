import { create } from 'zustand'
import type { BoardStage, Task } from '@/types'

interface BoardState {
  stages: BoardStage[]
  tasksByStage: Record<string, Task[]>
  isLoading: boolean
  loadBoard: (projectId: string) => Promise<void>
  moveTask: (taskId: string, toStage: string) => Promise<void>
  createStage: (projectId: string, name: string) => Promise<void>
  updateStage: (id: string, name: string) => Promise<void>
  deleteStage: (id: string, projectId: string) => Promise<void>
  reorderStages: (ids: string[]) => Promise<void>
  addTaskToStage: (task: Task) => void
  handleToggleInBoard: (taskId: string) => Promise<void>
}

export const useBoardStore = create<BoardState>((set, get) => ({
  stages: [],
  tasksByStage: {},
  isLoading: false,

  loadBoard: async (projectId: string) => {
    if (!window.api) return
    set({ isLoading: true })
    const stages = await window.api.board.getStages(projectId)
    const tasksByStage: Record<string, Task[]> = {}
    for (const s of stages) {
      tasksByStage[s.name] = await window.api.board.getTasksByStage(projectId, s.name)
    }
    set({ stages, tasksByStage, isLoading: false })
  },

  moveTask: async (taskId: string, toStage: string) => {
    if (!window.api) return
    const state = get()
    // Optimistic update
    let task: Task | null = null
    let fromStage: string | null = null
    for (const [stage, tasks] of Object.entries(state.tasksByStage)) {
      const idx = tasks.findIndex(t => t.id === taskId)
      if (idx >= 0) {
        task = tasks[idx]
        fromStage = stage
        break
      }
    }
    if (!task || !fromStage || fromStage === toStage) return
    const newTasksByStage = { ...state.tasksByStage }
    newTasksByStage[fromStage] = newTasksByStage[fromStage].filter(t => t.id !== taskId)
    if (!newTasksByStage[toStage]) newTasksByStage[toStage] = []
    newTasksByStage[toStage] = [...newTasksByStage[toStage], task]
    set({ tasksByStage: newTasksByStage })

    try {
      await window.api.board.moveTask(taskId, toStage)
    } catch {
      set({ tasksByStage: state.tasksByStage }) // rollback
    }
  },

  createStage: async (projectId: string, name: string) => {
    if (!window.api) return
    const stage = await window.api.board.createStage(projectId, name)
    set(state => ({
      stages: [...state.stages, stage],
      tasksByStage: { ...state.tasksByStage, [name]: [] },
    }))
  },

  updateStage: async (id: string, name: string) => {
    if (!window.api) return
    const oldStage = get().stages.find(s => s.id === id)
    if (!oldStage) return
    await window.api.board.updateStage(id, name)
    set(state => {
      const stages = state.stages.map(s => s.id === id ? { ...s, name } : s)
      const tasksByStage = { ...state.tasksByStage }
      tasksByStage[name] = tasksByStage[oldStage.name] || []
      delete tasksByStage[oldStage.name]
      return { stages, tasksByStage }
    })
  },

  deleteStage: async (id: string, projectId: string) => {
    if (!window.api) return
    const stage = get().stages.find(s => s.id === id)
    if (!stage) return
    await window.api.board.deleteStage(id, projectId)
    set(state => {
      const tasksByStage = { ...state.tasksByStage }
      // Move tasks to first remaining stage
      const firstRemaining = state.stages.find(s => s.id !== id)
      if (firstRemaining && tasksByStage[stage.name]) {
        tasksByStage[firstRemaining.name] = [
          ...(tasksByStage[firstRemaining.name] || []),
          ...tasksByStage[stage.name],
        ]
      }
      delete tasksByStage[stage.name]
      return {
        stages: state.stages.filter(s => s.id !== id),
        tasksByStage,
      }
    })
  },

  reorderStages: async (ids: string[]) => {
    if (!window.api) return
    await window.api.board.reorderStages(ids)
    set(state => {
      const idToStage = new Map(state.stages.map(s => [s.id, s]))
      const reordered = ids.map(id => idToStage.get(id)!).filter(Boolean)
      return { stages: reordered }
    })
  },

  addTaskToStage: (task: Task) => {
    const state = get()
    const firstStage = state.stages[0]
    if (!firstStage) return
    const stageName = firstStage.name
    set({
      tasksByStage: {
        ...state.tasksByStage,
        [stageName]: [task, ...(state.tasksByStage[stageName] || [])],
      },
    })
  },

  handleToggleInBoard: async (taskId: string) => {
    if (!window.api) return
    const state = get()
    // Find task in tasksByStage
    let task: Task | null = null
    let fromStage = ''
    for (const [stage, tasks] of Object.entries(state.tasksByStage)) {
      const found = tasks.find(t => t.id === taskId)
      if (found) {
        task = found
        fromStage = stage
        break
      }
    }
    if (!task || !fromStage) return

    const stages = state.stages
    if (stages.length === 0) return

    const lastStage = stages[stages.length - 1]
    const firstStage = stages[0]

    // Determine target stage
    const toStage = task.is_completed ? firstStage.name : lastStage.name

    // Optimistic move
    const newTasksByStage = { ...state.tasksByStage }
    newTasksByStage[fromStage] = newTasksByStage[fromStage].filter(t => t.id !== taskId)
    if (!newTasksByStage[toStage]) newTasksByStage[toStage] = []
    newTasksByStage[toStage] = [...newTasksByStage[toStage], { ...task, is_completed: task.is_completed ? 0 : 1 }]
    set({ tasksByStage: newTasksByStage })

    try {
      // Call backend toggle which also handles stage
      await window.api.tasks.toggleComplete(taskId)
    } catch {
      set({ tasksByStage: state.tasksByStage }) // rollback
    }
  },
}))
