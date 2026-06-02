import { useState, useEffect, useRef, useCallback } from 'react'
import { useUIStore } from '@/stores/uiStore'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { Inbox, Calendar, ListTodo, CheckCircle2, BarChart3, Clock, Columns, CalendarDays, Search, Moon, Sun } from 'lucide-react'

interface Command {
  id: string
  label: string
  icon: React.ComponentType<any>
  group: string
  action: () => void
}

interface Props {
  onClose: () => void
}

export function CommandPalette({ onClose }: Props) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const { setView, toggleDarkMode, isDarkMode, setSearchQuery, currentView } = useUIStore()
  const selectProject = useProjectStore((s) => s.selectProject)
  const projects = useProjectStore((s) => s.projects)
  const loadTasks = useTaskStore((s) => s.loadTasks)

  const commands: Command[] = [
    { id: 'view-inbox', label: '前往收件箱', icon: Inbox, group: '视图切换', action: () => { setView('inbox'); selectProject(null); loadTasks('inbox') } },
    { id: 'view-today', label: '前往今天', icon: Calendar, group: '视图切换', action: () => { setView('today'); selectProject(null); loadTasks('today') } },
    { id: 'view-planned', label: '前往计划', icon: ListTodo, group: '视图切换', action: () => { setView('planned'); selectProject(null); loadTasks('planned') } },
    { id: 'view-all', label: '前往全部', icon: Clock, group: '视图切换', action: () => { setView('all'); selectProject(null); loadTasks('all') } },
    { id: 'view-completed', label: '前往已完成', icon: CheckCircle2, group: '视图切换', action: () => { setView('completed'); selectProject(null); loadTasks('completed') } },
    { id: 'view-kanban', label: '前往看板', icon: Columns, group: '视图切换', action: () => { setView('kanban') } },
    { id: 'view-calendar', label: '前往日历', icon: CalendarDays, group: '视图切换', action: () => { setView('calendar') } },
    { id: 'view-stats', label: '前往统计', icon: BarChart3, group: '视图切换', action: () => { setView('stats') } },
    { id: 'view-dailylog', label: '前往日报', icon: Clock, group: '视图切换', action: () => { setView('dailyLog') } },
    { id: 'toggle-dark', label: isDarkMode ? '切换到浅色模式' : '切换到深色模式', icon: isDarkMode ? Sun : Moon, group: '偏好', action: toggleDarkMode },
    { id: 'search-tasks', label: '搜索任务...', icon: Search, group: '操作', action: () => { setView('all'); setSearchQuery(query) } },
  ]

  // Add project-specific commands
  for (const p of projects.filter(p => !p.is_inbox)) {
    commands.push({
      id: `project-${p.id}`,
      label: `项目: ${p.name}`,
      icon: () => <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />,
      group: '项目',
      action: () => {
        selectProject(p.id)
        if (currentView === 'kanban') { /* stay */ } else {
          setView('inbox'); loadTasks('inbox', p.id)
        }
      },
    })
  }

  const filtered = query.trim()
    ? commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands

  // Group filtered results
  const groups = new Map<string, Command[]>()
  for (const cmd of filtered) {
    if (!groups.has(cmd.group)) groups.set(cmd.group, [])
    groups.get(cmd.group)!.push(cmd)
  }

  const allFiltered = Array.from(groups.values()).flat()

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, allFiltered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const cmd = allFiltered[selectedIndex]
      if (cmd) { cmd.action(); onClose() }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }, [allFiltered, selectedIndex, onClose])

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="w-[520px] bg-[var(--bg-primary)] rounded-xl border border-[var(--border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search size={16} className="text-[var(--text-tertiary)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入命令或搜索..."
            className="flex-1 text-sm bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
          <kbd className="text-[10px] text-[var(--text-tertiary)] bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded border border-[var(--border)]">ESC</kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {Array.from(groups.entries()).map(([group, cmds]) => (
            <div key={group} className="mb-1">
              <div className="text-[10px] text-[var(--text-tertiary)] px-3 py-1 font-semibold tracking-wide">{group}</div>
              {cmds.map((cmd) => {
                const globalIdx = allFiltered.indexOf(cmd)
                return (
                  <button
                    key={cmd.id}
                    onClick={() => { cmd.action(); onClose() }}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      globalIdx === selectedIndex
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-[var(--text-primary)] hover:bg-[var(--hover)]'
                    }`}
                  >
                    <cmd.icon size={16} />
                    <span>{cmd.label}</span>
                  </button>
                )
              })}
            </div>
          ))}
          {allFiltered.length === 0 && (
            <div className="text-sm text-[var(--text-tertiary)] text-center py-8">无匹配结果</div>
          )}
        </div>
      </div>
    </div>
  )
}
