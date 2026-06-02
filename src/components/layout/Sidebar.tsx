import { useEffect, useState } from 'react'
import { useUIStore } from '@/stores/uiStore'
import { useProjectStore } from '@/stores/projectStore'
import { useTaskStore } from '@/stores/taskStore'
import { useTagStore } from '@/stores/tagStore'
import { usePomodoroStore } from '@/stores/pomodoroStore'
import { ProjectList } from '../projects/ProjectList'
import { TagManager } from '../tags/TagManager'
import { SmartListManager } from '../smartlists/SmartListManager'
import { AISettings } from '../settings/AISettings'
import { useAIStore } from '@/stores/aiStore'
import { Download, Upload } from 'lucide-react'
import type { ViewType } from '@/types'
import {
  Inbox, Calendar, ListTodo, CheckCircle2, Timer, ScanLine,
  ChevronLeft, ChevronDown, BarChart3, Clock, Palette, Columns, CalendarDays, Sparkles,
} from 'lucide-react'

const ACCENT_COLORS = [
  '#6366f1', // Indigo
  '#3b82f6', // Blue
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#ec4899', // Pink
  '#8b5cf6', // Violet
]

const navItems: { view: ViewType; label: string; icon: React.ComponentType<any> }[] = [
  { view: 'inbox', label: '收件箱', icon: Inbox },
  { view: 'today', label: '今天', icon: Calendar },
  { view: 'planned', label: '计划', icon: ListTodo },
  { view: 'all', label: '全部', icon: Timer },
  { view: 'completed', label: '已完成', icon: CheckCircle2 },
]

export function Sidebar() {
  const { currentView, setView, toggleSidebar, pomodoroOpen, setPomodoroOpen, accentColor, setAccentColor, addToast } = useUIStore()
  const selectProject = useProjectStore((s) => s.selectProject)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const [showTags, setShowTags] = useState(false)
  const [showSmartLists, setShowSmartLists] = useState(false)
  const [showColors, setShowColors] = useState(false)
  const [showAISettings, setShowAISettings] = useState(false)
  const aiEnabled = useAIStore((s) => s.enabled)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const loadTodayMinutes = usePomodoroStore((s) => s.loadTodayMinutes)

  // Load view counts
  useEffect(() => {
    const loadCounts = async () => {
      try {
        const [inbox, today, planned, all, completed] = await Promise.all([
          window.api.tasks.getByView('inbox'),
          window.api.tasks.getByView('today'),
          window.api.tasks.getByView('planned'),
          window.api.tasks.getByView('all'),
          window.api.tasks.getByView('completed'),
        ])
        setCounts({
          inbox: inbox.filter(t => !t.is_completed).length,
          today: today.filter(t => !t.is_completed).length,
          planned: planned.filter(t => !t.is_completed).length,
          all: all.filter(t => !t.is_completed).length,
          completed: completed.length,
        })
      } catch { /* ignore */ }
    }
    loadCounts()
    const interval = setInterval(loadCounts, 30000) // refresh every 30s
    return () => clearInterval(interval)
  }, [])

  const handleViewChange = (view: ViewType) => {
    setView(view)
    setPomodoroOpen(false)
    if (view === 'stats' || view === 'dailyLog' || view === 'calendar') return
    if (view === 'kanban') {
      // Keep project selection for kanban; if none selected, pick first non-inbox project
      if (!useProjectStore.getState().selectedProjectId) {
        const firstProject = useProjectStore.getState().projects.find(p => !p.is_inbox)
        if (firstProject) selectProject(firstProject.id)
      }
      return
    }
    selectProject(null)
    loadTasks(view)
  }

  const handlePomodoroToggle = () => {
    setPomodoroOpen(!pomodoroOpen)
    if (!pomodoroOpen) loadTodayMinutes()
  }

  return (
    <div className="flex flex-col h-full py-4 px-3">
      {/* Logo */}
      <div className="flex items-center justify-between px-2 mb-5">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shadow-sm"
            style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}c0)` }}
          >
            <span className="text-white text-xs font-bold">T</span>
          </div>
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">Todo</span>
        </div>
        <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors">
          <ChevronLeft size={15} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="space-y-0.5 mb-4">
        {navItems.map(({ view, label, icon: Icon }) => (
          <button
            key={view}
            onClick={() => handleViewChange(view)}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
              currentView === view
                ? 'text-white font-semibold shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
            }`}
            style={currentView === view ? { backgroundColor: accentColor } : {}}
          >
            <Icon size={16} />
            <span className="flex-1 text-left">{label}</span>
            {counts[view] !== undefined && counts[view] > 0 && (
              <span className={`text-xs tabular-nums min-w-[20px] h-5 flex items-center justify-center rounded-full px-1.5 ${
                currentView === view
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--hover)] text-[var(--text-tertiary)]'
              }`}>
                {counts[view]}
              </span>
            )}
          </button>
        ))}

        <button
          onClick={() => handleViewChange('dailyLog')}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
            currentView === 'dailyLog'
              ? 'text-white font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
          style={currentView === 'dailyLog' ? { backgroundColor: accentColor } : {}}
        >
          <Clock size={16} />
          <span>日报</span>
        </button>

        <button
          onClick={() => handleViewChange('kanban')}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
            currentView === 'kanban'
              ? 'text-white font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
          style={currentView === 'kanban' ? { backgroundColor: accentColor } : {}}
        >
          <Columns size={16} />
          <span>看板</span>
        </button>

        <button
          onClick={() => handleViewChange('calendar')}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
            currentView === 'calendar'
              ? 'text-white font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
          style={currentView === 'calendar' ? { backgroundColor: accentColor } : {}}
        >
          <CalendarDays size={16} />
          <span>日历</span>
        </button>

        <button
          onClick={() => handleViewChange('stats')}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
            currentView === 'stats'
              ? 'text-white font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
          style={currentView === 'stats' ? { backgroundColor: accentColor } : {}}
        >
          <BarChart3 size={16} />
          <span>统计</span>
        </button>
      </nav>

      <div className="border-t border-[var(--border)] my-2" />

      {/* Pomodoro */}
      <button
        onClick={handlePomodoroToggle}
        className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-all duration-150 ${
          pomodoroOpen
            ? 'bg-rose-900/20 text-rose-400 font-medium'
            : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="text-base">🍅</span>
        <span>番茄钟</span>
      </button>

      <ProjectList />

      <div className="border-t border-[var(--border)] my-2" />

      {/* Smart Lists */}
      <button
        onClick={() => setShowSmartLists(!showSmartLists)}
        className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] rounded-lg transition-colors"
      >
        <ChevronDown size={14} className={`transition-transform duration-150 ${showSmartLists ? '' : '-rotate-90'}`} />
        <span>智能列表</span>
      </button>
      {showSmartLists && <SmartListManager />}

      <div className="border-t border-[var(--border)] my-2" />

      {/* Tags */}
      <button
        onClick={() => setShowTags(!showTags)}
        className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] rounded-lg transition-colors"
      >
        <ChevronDown size={14} className={`transition-transform duration-150 ${showTags ? '' : '-rotate-90'}`} />
        <span>标签</span>
      </button>
      {showTags && <TagManager />}

      <div className="mt-auto pt-2 border-t border-[var(--border)] space-y-1">
        {/* Import / Export */}
        <div className="flex gap-1 px-2">
          <button
            onClick={async () => {
              try {
                const json = await window.api.data.export()
                const blob = new Blob([json], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url; a.download = `todolist-backup-${new Date().toISOString().split('T')[0]}.json`
                a.click()
                URL.revokeObjectURL(url)
                addToast('数据已导出')
              } catch { addToast('导出失败', 'error') }
            }}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs text-[var(--text-tertiary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)] transition-colors"
            title="导出数据"
          >
            <Download size={12} /> 导出
          </button>
          <button
            onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'; input.accept = '.json'
              input.onchange = async (e) => {
                const file = (e.target as HTMLInputElement).files?.[0]
                if (!file) return
                try {
                  const text = await file.text()
                  const ok = await window.api.data.import(text)
                  if (ok) {
                    addToast('数据导入成功，请刷新')
                    // Reload all stores
                    useProjectStore.getState().loadProjects()
                    useTaskStore.getState().loadTasks()
                    useTagStore.getState().loadTags()
                  } else {
                    addToast('导入失败，JSON 格式错误', 'error')
                  }
                } catch { addToast('导入失败', 'error') }
              }
              input.click()
            }}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs text-[var(--text-tertiary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)] transition-colors"
            title="导入数据"
          >
            <Upload size={12} /> 导入
          </button>
        </div>
        {/* Accent color picker */}
        <div>
          <button
            onClick={() => setShowColors(!showColors)}
            className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] transition-colors"
          >
            <Palette size={14} />
            <span>主题色</span>
            <span className="w-3.5 h-3.5 rounded-full ml-auto flex-shrink-0" style={{ backgroundColor: accentColor }} />
          </button>
          {showColors && (
            <div className="flex gap-1.5 px-2.5 pb-2 pt-1 animate-scale-in">
              {ACCENT_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => { setAccentColor(color); setShowColors(false) }}
                  className="w-6 h-6 rounded-full transition-transform hover:scale-110 flex-shrink-0"
                  style={{
                    backgroundColor: color,
                    outline: accentColor === color ? `2px solid ${color}` : 'none',
                    outlineOffset: 2,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* AI Settings */}
        <button
          onClick={() => setShowAISettings(true)}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-colors ${
            aiEnabled ? 'text-amber-500' : 'text-[var(--text-secondary)] hover:bg-[var(--hover)]'
          }`}
        >
          <Sparkles size={14} />
          <span>AI 设置 {aiEnabled ? '✓' : ''}</span>
        </button>

        {/* Scanlines toggle */}
        <button
          onClick={() => {
            document.body.classList.toggle('cyber-scanlines')
            addToast(document.body.classList.contains('cyber-scanlines') ? '扫描线已开启' : '扫描线已关闭')
          }}
          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] transition-colors"
        >
          <ScanLine size={16} />
          <span>扫描线</span>
        </button>
      </div>
      {showAISettings && <AISettings onClose={() => setShowAISettings(false)} />}
    </div>
  )
}
