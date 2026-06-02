export interface Project {
  id: string
  name: string
  color: string
  parent_id: string | null
  sort_order: number
  is_inbox: number
  created_at: string
  updated_at: string
}

export interface SmartList {
  id: string
  name: string
  filters_json: string
  icon: string
  sort_order: number
  created_at: string
}

export interface Task {
  id: string
  title: string
  note: string
  priority: number
  due_date: string | null
  due_time: string | null
  start_date: string | null
  is_completed: number
  completed_at: string | null
  project_id: string | null
  parent_id: string | null
  sort_order: number
  stage: string | null
  is_recurring: number
  recurring_type: string | null
  recurring_interval: number
  recurring_days: string | null
  project_name?: string
  project_color?: string
  created_at: string
  updated_at: string
}

export interface BoardStage {
  id: string
  project_id: string
  name: string
  sort_order: number
  task_count?: number
  created_at: string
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

export interface TimeLog {
  id: string
  task_id: string | null
  description: string
  start_hour: number | null
  end_hour: number | null
  duration_minutes: number | null
  source: string
  log_date: string
  task_title?: string
  project_color?: string
  created_at: string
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

export type ViewType = 'inbox' | 'today' | 'planned' | 'all' | 'completed' | 'kanban' | 'calendar' | 'stats' | 'dailyLog'

export interface ElectronApi {
  projects: {
    getAll: () => Promise<Project[]>
    create: (name: string, color: string, parentId?: string | null) => Promise<Project>
    update: (id: string, data: Partial<Project>) => Promise<Project>
    delete: (id: string) => Promise<boolean>
    reorder: (ids: string[]) => Promise<boolean>
  }
  tasks: {
    getAll: () => Promise<Task[]>
    getByProject: (projectId: string) => Promise<Task[]>
    getByView: (view: string) => Promise<Task[]>
    getByDateRange: (from: string, to: string) => Promise<Task[]>
    getSubtasks: (parentId: string) => Promise<Task[]>
    create: (data: Partial<Task>) => Promise<Task>
    update: (id: string, data: Partial<Task>) => Promise<Task>
    toggleComplete: (id: string) => Promise<Task>
    delete: (id: string) => Promise<boolean>
    batchUpdate: (ids: string[], data: Partial<Task>) => Promise<boolean>
    batchDelete: (ids: string[]) => Promise<boolean>
    reorder: (ids: string[]) => Promise<boolean>
    search: (query: string) => Promise<Task[]>
    filter: (filters: TaskFilters) => Promise<Task[]>
    getStats: () => Promise<Stats>
  }
  tags: {
    getAll: () => Promise<Tag[]>
    create: (name: string, color: string) => Promise<Tag>
    delete: (id: string) => Promise<boolean>
    update: (id: string, data: Partial<Tag>) => Promise<Tag>
    getForTask: (taskId: string) => Promise<Tag[]>
    setForTask: (taskId: string, tagIds: string[]) => Promise<boolean>
    getAllWithTaskCount: () => Promise<Tag[]>
  }
  pomodoro: {
    getSessions: (date?: string) => Promise<PomodoroSession[]>
    addSession: (taskId: string | null, durationMinutes: number) => Promise<PomodoroSession>
    getTodayMinutes: () => Promise<number>
  }
  timelog: {
    getByDate: (date: string) => Promise<TimeLog[]>
    create: (data: Partial<TimeLog>) => Promise<TimeLog>
    update: (id: string, data: Partial<TimeLog>) => Promise<TimeLog>
    delete: (id: string) => Promise<boolean>
  }
  board: {
    getStages: (projectId: string) => Promise<BoardStage[]>
    getTasksByStage: (projectId: string, stage: string) => Promise<Task[]>
    moveTask: (taskId: string, toStage: string) => Promise<Task>
    createStage: (projectId: string, name: string) => Promise<BoardStage>
    updateStage: (id: string, name: string) => Promise<BoardStage>
    deleteStage: (id: string, projectId: string) => Promise<boolean>
    reorderStages: (ids: string[]) => Promise<boolean>
  }
  smartlists: {
    getAll: () => Promise<SmartList[]>
    create: (name: string, filtersJson: string, icon: string) => Promise<SmartList>
    update: (id: string, data: Partial<SmartList>) => Promise<SmartList>
    delete: (id: string) => Promise<boolean>
    reorder: (ids: string[]) => Promise<boolean>
  }
  data: {
    export: () => Promise<string>
    import: (json: string) => Promise<boolean>
    createBackup: () => Promise<string>
  }
}

declare global {
  interface Window {
    api: ElectronApi
  }
}
