import { useState } from 'react'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useBoardStore } from '@/stores/boardStore'
import { Calendar, CheckCircle2, GripVertical, Pencil } from 'lucide-react'
import { format, isToday, isTomorrow, isPast } from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface Props {
  task: Task
}

export function KanbanCard({ task }: Props) {
  const selectTask = useTaskStore((s) => s.selectTask)
  const handleToggleInBoard = useBoardStore((s) => s.handleToggleInBoard)
  const [flashing, setFlashing] = useState(false)

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    if (isToday(date)) return { text: '今天', color: 'text-emerald-500' }
    if (isTomorrow(date)) return { text: '明天', color: 'text-amber-500' }
    if (isPast(date)) return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-red-500' }
    return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-[var(--text-tertiary)]' }
  }

  const dateInfo = formatDate(task.due_date)

  const handleCheck = (e: React.MouseEvent) => {
    e.stopPropagation()
    const cb = (e.currentTarget as HTMLElement).querySelector('.checkbox-circle')
    cb?.classList.add('bounce')
    setFlashing(true)
    handleToggleInBoard(task.id)
    setTimeout(() => {
      cb?.classList.remove('bounce')
      setFlashing(false)
    }, 400)
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/kanban-task-id', task.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onClick={() => selectTask(task)}
      className={`group kanban-card bg-[var(--bg-elevated)] border border-[var(--glass-border)] rounded-lg px-3 py-2.5 cursor-pointer transition-all duration-200 ${
        task.is_completed ? 'opacity-50' : 'hover:shadow-[0_0_12px_rgba(0,240,255,0.1)] hover:border-[var(--accent-cyan)]/40 hover:-translate-y-0.5'
      } ${flashing ? 'complete-flash' : ''}`}
    >
      <div className="flex items-start gap-2">
        <div
          className={`checkbox-circle flex-shrink-0 mt-0.5 ${task.is_completed ? 'checked' : ''}`}
          onClick={handleCheck}
        >
          {task.is_completed && <CheckCircle2 size={16} className="text-white" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-snug ${
            task.is_completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'
          } ${task.priority === 3 ? 'font-semibold' : task.priority === 2 ? 'font-medium' : ''}`}>
            {task.title}
          </p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {dateInfo && (
              <span className={`text-[10px] flex items-center gap-0.5 ${dateInfo.color}`}>
                <Calendar size={10} />
                {dateInfo.text}
              </span>
            )}
            {task.priority > 0 && (
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{
                  backgroundColor: task.priority === 3 ? 'var(--priority-high)' : task.priority === 2 ? 'var(--priority-mid)' : 'var(--priority-low)'
                }}
              />
            )}
            {task.note && (
              <span className="text-[10px] text-[var(--text-tertiary)]">
                <Pencil size={10} className="inline" />
              </span>
            )}
          </div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
          <GripVertical size={12} className="text-[var(--text-tertiary)]" />
        </div>
      </div>
    </div>
  )
}
