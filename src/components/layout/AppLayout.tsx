import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { TaskDetail } from '../tasks/TaskDetail'
import { TaskList } from '../tasks/TaskList'
import { PomodoroTimer } from '../pomodoro/PomodoroTimer'
import { StatsPanel } from '../stats/StatsPanel'
import { useUIStore } from '@/stores/uiStore'
import { useTaskStore } from '@/stores/taskStore'

export function AppLayout() {
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen)
  const currentView = useUIStore((s) => s.currentView)
  const pomodoroOpen = useUIStore((s) => s.pomodoroOpen)
  const selectedTask = useTaskStore((s) => s.selectedTask)

  const showMainContent = !pomodoroOpen && currentView !== 'stats'

  return (
    <div className="flex h-screen w-screen bg-[var(--bg-primary)]">
      {/* Sidebar */}
      <div
        className={`flex-shrink-0 border-r border-[var(--border)] bg-[var(--bg-sidebar)] transition-all duration-200 ${
          isSidebarOpen ? 'w-60' : 'w-0 overflow-hidden'
        }`}
      >
        {isSidebarOpen && <Sidebar />}
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          {pomodoroOpen ? (
            <div className="flex-1 overflow-y-auto flex items-start justify-center pt-8">
              <div className="w-80">
                <PomodoroTimer />
              </div>
            </div>
          ) : currentView === 'stats' ? (
            <StatsPanel />
          ) : (
            <TaskList />
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selectedTask && (
        <div className="w-80 flex-shrink-0 border-l border-[var(--border)] bg-[var(--bg-secondary)] slide-in-right overflow-y-auto">
          <TaskDetail task={selectedTask} />
        </div>
      )}
    </div>
  )
}
