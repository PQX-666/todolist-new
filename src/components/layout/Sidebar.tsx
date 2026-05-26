import { useUIStore } from '@/stores/uiStore'
import { useProjectStore } from '@/stores/projectStore'
import { useTaskStore } from '@/stores/taskStore'
import { usePomodoroStore } from '@/stores/pomodoroStore'
import { ProjectList } from '../projects/ProjectList'
import { TagManager } from '../tags/TagManager'
import type { ViewType } from '@/types'
import {
  Inbox, Calendar, ListTodo, CheckCircle2, Sun, Moon, Timer,
  ChevronLeft, ChevronDown, BarChart3,
} from 'lucide-react'
import { useState } from 'react'

const navItems: { view: ViewType; label: string; icon: React.ComponentType<any> }[] = [
  { view: 'inbox', label: '收件箱', icon: Inbox },
  { view: 'today', label: '今天', icon: Calendar },
  { view: 'planned', label: '计划', icon: ListTodo },
  { view: 'all', label: '全部', icon: Timer },
  { view: 'completed', label: '已完成', icon: CheckCircle2 },
]

export function Sidebar() {
  const { currentView, setView, isDarkMode, toggleDarkMode, toggleSidebar, pomodoroOpen, setPomodoroOpen } = useUIStore()
  const selectProject = useProjectStore((s) => s.selectProject)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const [showTags, setShowTags] = useState(false)
  const loadTodayMinutes = usePomodoroStore((s) => s.loadTodayMinutes)

  const handleViewChange = (view: ViewType) => {
    setView(view)
    selectProject(null)
    setPomodoroOpen(false)
    if (view === 'stats') return
    loadTasks(view)
  }

  const handlePomodoroToggle = () => {
    setPomodoroOpen(!pomodoroOpen)
    if (!pomodoroOpen) {
      loadTodayMinutes()
    }
  }

  return (
    <div className="flex flex-col h-full py-4 px-3">
      <div className="flex items-center justify-between px-2 mb-4">
        <span className="text-sm font-bold tracking-wide text-[var(--text-secondary)]">TODO</span>
        <button
          onClick={toggleSidebar}
          className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-secondary)]"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <nav className="space-y-0.5 mb-4">
        {navItems.map(({ view, label, icon: Icon }) => (
          <button
            key={view}
            onClick={() => handleViewChange(view)}
            className={`w-full flex items-center gap-3 px-2 py-1.5 rounded-md text-sm transition-colors ${
              currentView === view
                ? 'bg-[var(--accent)] text-white font-medium shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}

        {/* Stats */}
        <button
          onClick={() => handleViewChange('stats')}
          className={`w-full flex items-center gap-3 px-2 py-1.5 rounded-md text-sm transition-colors ${
            currentView === 'stats'
              ? 'bg-[var(--accent)] text-white font-medium shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <BarChart3 size={16} />
          <span>统计</span>
        </button>
      </nav>

      <div className="border-t border-[var(--border)] my-1" />

      {/* Pomodoro toggle */}
      <button
        onClick={handlePomodoroToggle}
        className={`w-full flex items-center gap-3 px-2 py-1.5 rounded-md text-sm transition-colors ${
          pomodoroOpen
            ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 font-medium'
            : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="text-base">🍅</span>
        <span>番茄钟</span>
      </button>

      {/* Projects */}
      <ProjectList />

      <div className="border-t border-[var(--border)] my-1" />

      <button
        onClick={() => setShowTags(!showTags)}
        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] rounded-md transition-colors"
      >
        <ChevronDown size={14} className={`transition-transform ${showTags ? '' : '-rotate-90'}`} />
        <span>标签</span>
      </button>
      {showTags && <TagManager />}

      <div className="mt-auto pt-2 border-t border-[var(--border)]">
        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center gap-3 px-2 py-1.5 rounded-md text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] transition-colors"
        >
          {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          <span>{isDarkMode ? '浅色模式' : '深色模式'}</span>
        </button>
      </div>
    </div>
  )
}
