import { useState, useEffect, useCallback, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { useProjectStore } from '@/stores/projectStore'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, isToday, addWeeks, subWeeks } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'

type CalendarMode = 'month' | 'week'

export function CalendarView() {
  const [mode, setMode] = useState<CalendarMode>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [tasks, setTasks] = useState<Task[]>([])
  const [unscheduledTasks, setUnscheduledTasks] = useState<Task[]>([])
  const [draggedTask, setDraggedTask] = useState<string | null>(null)
  const [dragOverDate, setDragOverDate] = useState<string | null>(null)
  const selectTask = useTaskStore((s) => s.selectTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const addToast = useUIStore((s) => s.addToast)
  const setView = useUIStore((s) => s.setView)
  const sidebarRef = useRef<HTMLDivElement>(null)

  const unscheduledVirtualizer = useVirtualizer({
    count: unscheduledTasks.length,
    getScrollElement: () => sidebarRef.current,
    estimateSize: () => 36,
    overscan: 5,
  })

  const loadTasks = useCallback(async () => {
    if (!window.api) return
    let from: string, to: string
    if (mode === 'month') {
      const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 })
      const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 })
      from = format(start, 'yyyy-MM-dd')
      to = format(end, 'yyyy-MM-dd')
    } else {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 })
      const end = endOfWeek(currentDate, { weekStartsOn: 1 })
      from = format(start, 'yyyy-MM-dd')
      to = format(end, 'yyyy-MM-dd')
    }
    const rangeTasks = await window.api.tasks.getByDateRange(from, to)
    // Filter by project if selected
    const filtered = selectedProjectId
      ? rangeTasks.filter(t => t.project_id === selectedProjectId)
      : rangeTasks
    setTasks(filtered)

    // Load unscheduled tasks
    const all = selectedProjectId
      ? await window.api.tasks.getByProject(selectedProjectId)
      : await window.api.tasks.getByView('all')
    setUnscheduledTasks(all.filter(t => !t.due_date && !t.is_completed))
  }, [currentDate, mode, selectedProjectId])

  useEffect(() => { loadTasks() }, [loadTasks])

  const goPrev = () => {
    if (mode === 'month') setCurrentDate(subMonths(currentDate, 1))
    else setCurrentDate(subWeeks(currentDate, 1))
  }
  const goNext = () => {
    if (mode === 'month') setCurrentDate(addMonths(currentDate, 1))
    else setCurrentDate(addWeeks(currentDate, 1))
  }
  const goToday = () => setCurrentDate(new Date())

  const handleDropOnDate = async (dateStr: string) => {
    if (!draggedTask) return
    await updateTask(draggedTask, { due_date: dateStr })
    addToast(`已安排到 ${dateStr}`)
    loadTasks()
    setDraggedTask(null)
    setDragOverDate(null)
  }

  const handleTaskClick = (task: Task) => {
    selectTask(task)
    setView('all')
  }

  const handleUnscheduleDrop = async () => {
    if (!draggedTask) return
    await updateTask(draggedTask, { due_date: null })
    addToast('已取消日期')
    loadTasks()
    setDraggedTask(null)
    setDragOverDate(null)
  }

  // Generate calendar days
  const generateDays = () => {
    const days: Date[] = []
    if (mode === 'month') {
      const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 })
      const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 })
      let day = start
      while (day <= end) {
        days.push(day)
        day = addDays(day, 1)
      }
    } else {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 })
      for (let i = 0; i < 7; i++) {
        days.push(addDays(start, i))
      }
    }
    return days
  }

  const days = generateDays()
  const weekDayLabels = ['一', '二', '三', '四', '五', '六', '日']
  const titleLabel = mode === 'month'
    ? format(currentDate, 'yyyy年 M月', { locale: zhCN })
    : format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'M月d日', { locale: zhCN }) + ' - ' + format(addDays(startOfWeek(currentDate, { weekStartsOn: 1 }), 6), 'M月d日', { locale: zhCN })
  const isCurrentPeriod = mode === 'month'
    ? isSameMonth(currentDate, new Date())
    : isSameDay(currentDate, new Date())

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--bg-primary)]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{titleLabel}</h2>
          <div className="flex items-center gap-1">
            <button onClick={goPrev} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors">
              <ChevronLeft size={16} />
            </button>
            <button onClick={goNext} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-secondary)] transition-colors">
              <ChevronRight size={16} />
            </button>
          </div>
          {!isCurrentPeriod && (
            <button onClick={goToday} className="text-xs px-3 py-1 rounded-full bg-[var(--accent-light)] text-[var(--accent)] font-medium hover:opacity-80 transition-opacity">
              今天
            </button>
          )}
        </div>
        <div className="flex items-center bg-[var(--bg-elevated)] rounded-lg border border-[var(--border)] p-0.5">
          <button
            onClick={() => setMode('month')}
            className={`px-3 py-1 text-xs rounded-md transition-colors ${mode === 'month' ? 'bg-[var(--bg-primary)] shadow-sm text-[var(--text-primary)] font-medium' : 'text-[var(--text-tertiary)]'}`}
          >
            月
          </button>
          <button
            onClick={() => setMode('week')}
            className={`px-3 py-1 text-xs rounded-md transition-colors ${mode === 'week' ? 'bg-[var(--bg-primary)] shadow-sm text-[var(--text-primary)] font-medium' : 'text-[var(--text-tertiary)]'}`}
          >
            周
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Calendar grid */}
        <div className="flex-1 overflow-y-auto">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-[var(--border)]">
            {weekDayLabels.map((label, i) => (
              <div key={label} className={`px-3 py-2 text-xs font-medium text-[var(--text-tertiary)] text-center ${i >= 5 ? 'text-red-400/60' : ''}`}>
                {label}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className={`grid grid-cols-7 ${mode === 'month' ? 'grid-rows-[repeat(auto-fill,minmax(100px,1fr))]' : ''}`}>
            {days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd')
              const dayTasks = tasks.filter(t => t.due_date === dateStr)
              const isCurrentMonth = isSameMonth(day, currentDate)
              const isTodayDate = isToday(day)
              const isDragOver = dragOverDate === dateStr

              return (
                <div
                  key={dateStr}
                  className={`min-h-[100px] border-b border-r border-[var(--border)] p-1.5 transition-colors ${
                    !isCurrentMonth ? 'bg-[var(--bg-elevated)]/50' : ''
                  } ${isDragOver ? 'bg-[var(--accent-light)] border-[var(--accent)]' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    setDragOverDate(dateStr)
                  }}
                  onDragLeave={() => setDragOverDate(null)}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleDropOnDate(dateStr)
                  }}
                >
                  <div className={`text-xs mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                    isTodayDate ? 'bg-[var(--accent)] text-white font-bold' : isCurrentMonth ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
                  }`}>
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-0.5">
                    {dayTasks.slice(0, mode === 'month' ? 3 : 6).map((task) => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/calendar-task-id', task.id)
                          setDraggedTask(task.id)
                        }}
                        onDragEnd={() => setDraggedTask(null)}
                        onClick={(e) => { e.stopPropagation(); handleTaskClick(task) }}
                        className="text-[10px] px-1.5 py-0.5 rounded cursor-pointer truncate hover:opacity-80 transition-opacity"
                        style={{
                          backgroundColor: task.project_color ? `${task.project_color}18` : 'var(--accent-light)',
                          color: task.project_color || 'var(--accent)',
                          borderLeft: task.project_color ? `2px solid ${task.project_color}` : `2px solid var(--accent)`,
                        }}
                      >
                        {task.title}
                      </div>
                    ))}
                    {dayTasks.length > (mode === 'month' ? 3 : 6) && (
                      <div className="text-[10px] text-[var(--text-tertiary)] px-1.5">
                        +{dayTasks.length - (mode === 'month' ? 3 : 6)} 更多
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Unscheduled sidebar */}
        <div ref={sidebarRef} className="w-56 flex-shrink-0 border-l border-[var(--border)] bg-[var(--bg-secondary)] p-3 overflow-y-auto">
          <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-3 tracking-wide flex items-center gap-1.5">
            <Calendar size={12} /> 未排期
            <span className="bg-[var(--border)] text-[var(--text-tertiary)] px-1.5 py-0.5 rounded-full text-[10px]">{unscheduledTasks.length}</span>
          </h3>
          <div
            className="min-h-[60px] rounded-lg border border-dashed border-[var(--border)] p-2 transition-colors"
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
            }}
            onDrop={handleUnscheduleDrop}
          >
            {unscheduledTasks.length === 0 ? (
              <p className="text-[10px] text-[var(--text-tertiary)] text-center py-4">没有未排期的任务</p>
            ) : (
              <div style={{ height: `${unscheduledVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
                {unscheduledVirtualizer.getVirtualItems().map((virtualItem) => {
                  const task = unscheduledTasks[virtualItem.index]
                  return (
                    <div
                      key={task.id}
                      data-index={virtualItem.index}
                      ref={unscheduledVirtualizer.measureElement}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/calendar-task-id', task.id)
                        setDraggedTask(task.id)
                      }}
                      onDragEnd={() => setDraggedTask(null)}
                      onClick={() => handleTaskClick(task)}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        transform: `translateY(${virtualItem.start}px)`,
                      }}
                      className="text-xs px-2 py-1.5 rounded-lg cursor-pointer hover:shadow-sm transition-all bg-[var(--bg-primary)] border border-[var(--border)] truncate"
                    >
                      <div className="flex items-center gap-1.5">
                        {task.project_color && (
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: task.project_color }} />
                        )}
                        <span className="truncate">{task.title}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
