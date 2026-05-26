import { useUIStore } from '@/stores/uiStore'
import { SearchBar } from '../common/SearchBar'
import { FilterBar } from '../common/FilterBar'
import { PanelLeft } from 'lucide-react'

export function Header() {
  const { toggleSidebar, currentView, isSidebarOpen, pomodoroOpen } = useUIStore()

  const viewLabels: Record<string, string> = {
    inbox: '收件箱',
    today: '今天',
    planned: '计划',
    all: '全部',
    completed: '已完成',
    stats: '数据统计',
  }

  const title = pomodoroOpen ? '🍅 番茄钟' : viewLabels[currentView] || ''
  const showSearch = !pomodoroOpen && currentView !== 'stats'

  return (
    <div className="h-12 flex items-center gap-3 px-4 border-b border-[var(--border)] bg-[var(--bg-primary)] flex-shrink-0">
      {!isSidebarOpen && (
        <button
          onClick={toggleSidebar}
          className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-secondary)]"
        >
          <PanelLeft size={18} />
        </button>
      )}
      <h1 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h1>
      <div className="flex-1" />
      {showSearch && (
        <>
          <FilterBar />
          <SearchBar />
        </>
      )}
    </div>
  )
}
