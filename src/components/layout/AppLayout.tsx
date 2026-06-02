import { useEffect, useState } from 'react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { TaskDetail } from '../tasks/TaskDetail'
import { TaskList } from '../tasks/TaskList'
import { PomodoroTimer } from '../pomodoro/PomodoroTimer'
import { StatsPanel } from '../stats/StatsPanel'
import { DailyLog } from '../dailylog/DailyLog'
import { KanbanBoard } from '../board/KanbanBoard'
import { CalendarView } from '../calendar/CalendarView'
import { CommandPalette } from '../common/CommandPalette'
import { ShortcutHelp } from '../common/ShortcutHelp'
import { useUIStore } from '@/stores/uiStore'
import { useTaskStore } from '@/stores/taskStore'

export function AppLayout() {
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen)
  const currentView = useUIStore((s) => s.currentView)
  const pomodoroOpen = useUIStore((s) => s.pomodoroOpen)
  const selectedTask = useTaskStore((s) => s.selectedTask)
  const setSearchQuery = useUIStore((s) => s.setSearchQuery)
  const setView = useUIStore((s) => s.setView)
  const selectTask = useTaskStore((s) => s.selectTask)
  const undoToggle = useTaskStore((s) => s.undoToggle)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)

  // Listen for global shortcuts from Electron main process
  useEffect(() => {
    const handleNewTask = () => {
      const el = document.querySelector('[data-quick-add]') as HTMLInputElement
      el?.focus()
    }
    const handleFocusSearch = () => {
      const el = document.querySelector('[data-search-input]') as HTMLInputElement
      el?.focus()
    }
    const api = window.api as any
    if (api?.onShortcut) {
      const unsub1 = api.onShortcut('shortcut:newTask', handleNewTask)
      const unsub2 = api.onShortcut('shortcut:focusSearch', handleFocusSearch)
      return () => { unsub1(); unsub2() }
    }
  }, [])

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable

      // Ctrl+K / Cmd+K = command palette
      if (e.key === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault()
        setShowCommandPalette(true)
        return
      }

      // Ctrl+Shift+K / Cmd+Shift+K = AI command center
      if (e.key === 'k' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault()
        setView('all')
        setSearchQuery('')
        setTimeout(() => {
          const el = document.querySelector('[data-ai-command]') as HTMLInputElement
          el?.focus()
        }, 100)
        return
      }

      // ? = show shortcut help
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !inInput) {
        e.preventDefault()
        setShowShortcuts(true)
        return
      }

      // N = focus quick-add
      if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !inInput) {
        e.preventDefault()
        const el = document.querySelector('[data-quick-add]') as HTMLInputElement
        el?.focus()
        return
      }

      // Ctrl+Z = undo toggle/delete (only when not focused on an input)
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !inInput) {
        e.preventDefault()
        undoToggle()
        return
      }

      // Esc = close detail / clear search
      if (e.key === 'Escape') {
        selectTask(null)
        setSearchQuery('')
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectTask, setSearchQuery, setView, undoToggle])

  return (
    <div className="flex h-screen w-screen bg-[var(--bg-primary)]">
      <div
        className={`flex-shrink-0 border-r border-[var(--border)] sidebar-glass transition-all duration-[250ms] ${
          isSidebarOpen ? 'w-60' : 'w-0 overflow-hidden'
        }`}
      >
        {isSidebarOpen && <Sidebar />}
      </div>

      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          {pomodoroOpen ? (
            <div className="flex-1 overflow-y-auto flex items-start justify-center pt-12">
              <PomodoroTimer />
            </div>
          ) : currentView === 'stats' ? (
            <StatsPanel />
          ) : currentView === 'dailyLog' ? (
            <DailyLog />
          ) : currentView === 'kanban' ? (
            <KanbanBoard />
          ) : currentView === 'calendar' ? (
            <CalendarView />
          ) : (
            <TaskList />
          )}
        </div>
      </div>

      {selectedTask && (
        <div
          className="w-80 flex-shrink-0 border-l border-[var(--border-glow)] bg-[var(--bg-secondary)] slide-in-right overflow-y-auto shadow-lg"
          onKeyDown={(e) => { if (e.key === 'Escape') selectTask(null) }}
        >
          <TaskDetail task={selectedTask} />
        </div>
      )}

      {showCommandPalette && <CommandPalette onClose={() => setShowCommandPalette(false)} />}
      {showShortcuts && <ShortcutHelp onClose={() => setShowShortcuts(false)} />}
    </div>
  )
}
