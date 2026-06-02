import { useUIStore } from '@/stores/uiStore'
import { useProjectStore } from '@/stores/projectStore'
import { SearchBar } from '../common/SearchBar'
import { FilterBar } from '../common/FilterBar'
import { PanelLeft, HelpCircle } from 'lucide-react'

export function Header() {
  const { toggleSidebar, currentView, isSidebarOpen, pomodoroOpen } = useUIStore()
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const projects = useProjectStore((s) => s.projects)

  const viewLabels: Record<string, string> = {
    inbox: '收件箱', today: '今天', planned: '计划', all: '全部',
    completed: '已完成', kanban: '看板', calendar: '日历', stats: '数据统计', dailyLog: '日报',
  }

  let title = pomodoroOpen ? '🍅 番茄钟' : viewLabels[currentView] || ''
  if (currentView === 'kanban' && selectedProjectId) {
    const project = projects.find(p => p.id === selectedProjectId)
    title = `📋 ${project?.name || '看板'}`
  }
  const showSearch = !pomodoroOpen && currentView !== 'stats' && currentView !== 'dailyLog' && currentView !== 'kanban' && currentView !== 'calendar'

  return (
    <div className="relative z-10 h-12 flex items-center gap-3 px-4 border-b border-[var(--border)] bg-[var(--bg-primary)]/80 backdrop-blur-md flex-shrink-0">
      {!isSidebarOpen && (
        <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] hover:text-[var(--accent-cyan)] transition-colors">
          <PanelLeft size={18} />
        </button>
      )}
      <h1 className="text-base font-semibold text-[var(--accent-cyan)] font-display tracking-wider cyber-text-glow">{title}</h1>
      <div className="flex-1" />
      <button
        onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))}
        className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[var(--hover)]"
        title="查看快捷键"
      >
        <HelpCircle size={14} /> 快捷键
      </button>
      {showSearch && (
        <>
          <FilterBar />
          <SearchBar />
        </>
      )}
    </div>
  )
}
