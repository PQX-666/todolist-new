export interface Project {
  id: string
  name: string
  color: string
  sort_order: number
  is_inbox: number
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  title: string
  note: string
  priority: number
  due_date: string | null
  due_time: string | null
  is_completed: number
  completed_at: string | null
  project_id: string | null
  parent_id: string | null
  sort_order: number
  is_recurring: number
  recurring_type: string | null  // 'daily' | 'weekly' | 'monthly' | 'weekdays'
  recurring_interval: number
  recurring_days: string | null
  project_name?: string
  project_color?: string
  created_at: string
  updated_at: string
}

export interface Tag {
  id: string
  name: string
  color: string
  created_at: string
  task_count?: number
}

export interface TaskFilters {
  priority?: number | null
  project_id?: string | null
  tag_id?: string | null
  has_date?: boolean
}

export interface PomodoroSession {
  id: string
  task_id: string | null
  duration_minutes: number
  completed_at: string
}

export interface Stats {
  todayCompleted: number
  weekCompleted: number
  totalCompleted: number
  totalTasks: number
  completionRate: number
  dailyStats: { date: string; count: number }[]
  projectStats: { name: string; color: string; count: number }[]
}

export type ViewType = 'inbox' | 'today' | 'planned' | 'all' | 'completed' | 'stats'

export interface ElectronApi {
  projects: {
    getAll: () => Promise<Project[]>
    create: (name: string, color: string) => Promise<Project>
    update: (id: string, data: Partial<Project>) => Promise<Project>
    delete: (id: string) => Promise<boolean>
    reorder: (ids: string[]) => Promise<boolean>
  }
  tasks: {
    getAll: () => Promise<Task[]>
    getByProject: (projectId: string) => Promise<Task[]>
    getByView: (view: string) => Promise<Task[]>
    getSubtasks: (parentId: string) => Promise<Task[]>
    create: (data: Partial<Task>) => Promise<Task>
    update: (id: string, data: Partial<Task>) => Promise<Task>
    toggleComplete: (id: string) => Promise<Task>
    delete: (id: string) => Promise<boolean>
    reorder: (ids: string[]) => Promise<boolean>
    search: (query: string) => Promise<Task[]>
    filter: (filters: TaskFilters) => Promise<Task[]>
    getStats: () => Promise<Stats>
  }
  tags: {
    getAll: () => Promise<Tag[]>
    create: (name: string, color: string) => Promise<Tag>
    delete: (id: string) => Promise<boolean>
    getForTask: (taskId: string) => Promise<Tag[]>
    setForTask: (taskId: string, tagIds: string[]) => Promise<boolean>
    getAllWithTaskCount: () => Promise<Tag[]>
  }
  pomodoro: {
    getSessions: (date?: string) => Promise<PomodoroSession[]>
    addSession: (taskId: string | null, durationMinutes: number) => Promise<PomodoroSession>
    getTodayMinutes: () => Promise<number>
  }
}

declare global {
  interface Window {
    api: ElectronApi
  }
}
