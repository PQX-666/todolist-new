import { useEffect, useState } from 'react'
import { useTimeLogStore } from '@/stores/timeLogStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { TimeEntryForm } from './TimeEntryForm'
import { format, addDays, subDays } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Coffee, ExternalLink } from 'lucide-react'
import type { TimeLog } from '@/types'

export function DailyLog() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showForm, setShowForm] = useState(false)
  const [editingLog, setEditingLog] = useState<TimeLog | null>(null)
  const [quickHour, setQuickHour] = useState<number | undefined>(undefined)
  const { logs, isLoading, loadByDate, deleteLog } = useTimeLogStore()
  const tasks = useTaskStore((s) => s.tasks)
  const selectTask = useTaskStore((s) => s.selectTask)
  const setView = useUIStore((s) => s.setView)

  const dateStr = format(selectedDate, 'yyyy-MM-dd')
  const dateLabel = format(selectedDate, 'M月d日 EEEE', { locale: zhCN })
  const isToday = dateStr === format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    loadByDate(dateStr)
  }, [dateStr])

  const handlePrevDay = () => setSelectedDate(subDays(selectedDate, 1))
  const handleNextDay = () => setSelectedDate(addDays(selectedDate, 1))
  const handleToday = () => setSelectedDate(new Date())

  const handleDelete = async (id: string) => {
    if (confirm('删除这条记录？')) await deleteLog(id)
  }

  const handleTaskLink = (taskId: string | null) => {
    if (!taskId) return
    const task = tasks.find(t => t.id === taskId)
    if (task) {
      selectTask(task)
      setView('all')
    }
  }

  const getLogForHour = (hour: number): TimeLog[] => {
    return logs.filter(l => {
      const start = l.start_hour ?? 0
      const end = l.end_hour ?? 0
      return hour >= start && hour < end
    })
  }

  const hourlySummary: { hour: number; log: TimeLog | undefined }[] = Array.from({ length: 24 }, (_, i) => {
    const hourLogs = getLogForHour(i)
    return { hour: i, log: hourLogs.length > 0 ? hourLogs[0] : undefined }
  })

  const pomodoroLogs = logs.filter(l => l.source === 'pomodoro')
  const manualLogs = logs.filter(l => l.source === 'manual')

  return (
    <div className="flex-1 overflow-y-auto animate-fade-in">
      {/* Date header */}
      <div className="sticky top-0 z-10 bg-[var(--bg-primary)]/90 backdrop-blur-md border-b border-[var(--border)] px-6 py-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button onClick={handlePrevDay} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors">
              <ChevronLeft size={18} />
            </button>
            <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">{dateLabel}</h2>
            <button onClick={handleNextDay} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors">
              <ChevronRight size={18} />
            </button>
            {!isToday && (
              <button onClick={handleToday} className="ml-2 text-xs px-3 py-1 rounded-full bg-[var(--accent-light)] text-[var(--accent)] font-medium hover:opacity-80 transition-opacity">
                回到今天
              </button>
            )}
          </div>
          <button
            onClick={() => { setEditingLog(null); setQuickHour(undefined); setShowForm(true) }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl [background:var(--accent-gradient)] text-white text-sm font-semibold hover:opacity-90 transition-all shadow-md hover:shadow-lg"
          >
            <Plus size={15} /> 记录
          </button>
        </div>

        {logs.length > 0 && (
          <div className="flex gap-5 text-sm">
            <span className="text-[var(--text-secondary)]">🍅 {pomodoroLogs.length} 次番茄钟</span>
            <span className="text-[var(--text-secondary)]">📝 {manualLogs.length} 条手动记录</span>
            <span className="text-[var(--text-secondary)] font-medium">⏱ {logs.reduce((sum, l) => sum + (l.duration_minutes || 0), 0)} 分钟</span>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="px-6 py-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-[var(--text-tertiary)] text-sm">加载中...</div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center mb-4 shadow-sm">
              <Coffee size={32} className="text-[var(--text-tertiary)] opacity-40" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-secondary)] mb-1.5">今天还没有记录</h3>
            <p className="text-sm text-[var(--text-tertiary)] mb-5">记录下你的时间去向吧</p>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl [background:var(--accent-gradient)] text-white text-sm font-semibold hover:opacity-90 shadow-md"
            >
              <Plus size={15} /> 添加第一条记录
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {hourlySummary.map(({ hour, log }) => (
              <div
                key={hour}
                className={`flex items-center gap-3 rounded-lg transition-all px-2 py-1.5 min-h-[40px] ${
                  log ? '' : 'hover:bg-[var(--hover)]'
                }`}
              >
                {/* Hour + dot */}
                <div className="w-14 flex items-center gap-2 flex-shrink-0">
                  <span className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: log?.project_color || 'var(--border)' }}
                  />
                  <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                    {String(hour).padStart(2, '0')}:00
                  </span>
                </div>

                {log ? (
                  <div
                    className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-sm group transition-all hover:shadow-sm"
                    style={{
                      backgroundColor: log.project_color ? `${log.project_color}12` : 'var(--bg-elevated)',
                      borderLeft: log.project_color ? `3px solid ${log.project_color}` : '3px solid var(--border)',
                    }}
                  >
                    <span className="text-base">{log.source === 'pomodoro' ? '🍅' : '📝'}</span>
                    <span className="text-[var(--text-primary)] flex-1">{log.description}</span>
                    {log.task_title && (
                      <span className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-primary)] px-2 py-0.5 rounded-full">
                        {log.task_title}
                      </span>
                    )}
                    {log.task_id && (
                      <button
                        onClick={() => handleTaskLink(log.task_id)}
                        className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors"
                        title="跳转到任务"
                      >
                        <ExternalLink size={12} />
                      </button>
                    )}
                    {log.duration_minutes && (
                      <span className="text-xs text-[var(--text-tertiary)] tabular-nums font-medium">{log.duration_minutes}分钟</span>
                    )}
                    <div className="hidden group-hover:flex items-center gap-1 ml-1">
                      <button
                        onClick={() => { setEditingLog(log); setShowForm(true) }}
                        className="p-1 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)]"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={() => handleDelete(log.id)}
                        className="p-1 rounded-lg hover:bg-[var(--danger)]/10 text-[var(--text-tertiary)] hover:text-[var(--danger)]"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => { setEditingLog(null); setQuickHour(hour); setShowForm(true) }}
                    className="flex-1 border-b border-dashed border-[var(--border)] h-5 cursor-pointer hover:border-[var(--accent)] hover:border-solid transition-colors rounded"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <TimeEntryForm
          log={editingLog}
          date={dateStr}
          tasks={tasks}
          defaultHour={quickHour}
          onClose={() => { setShowForm(false); setEditingLog(null); setQuickHour(undefined) }}
        />
      )}
    </div>
  )
}
