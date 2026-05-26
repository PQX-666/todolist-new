import { useState } from 'react'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { SubtaskList } from './SubtaskList'
import { Calendar, GripVertical, ChevronDown, ChevronRight } from 'lucide-react'
import { format, isToday, isTomorrow, isPast } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const priorityColors: Record<number, string> = {
  0: '',
  1: 'text-blue-500',
  2: 'text-amber-500',
  3: 'text-red-500',
}

const priorityLabels: Record<number, string> = {
  0: '',
  1: '!!',
  2: '!!!',
  3: '!!!!',
}

interface Props {
  task: Task
}

export function TaskItem({ task }: Props) {
  const [expanded, setExpanded] = useState(false)
  const toggleComplete = useTaskStore((s) => s.toggleComplete)
  const selectTask = useTaskStore((s) => s.selectTask)
  const selectedTask = useTaskStore((s) => s.selectedTask)
  const { searchQuery, setView } = useUIStore()

  const isSelected = selectedTask?.id === task.id

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    if (isToday(date)) return { text: '今天', color: 'text-[var(--success)]' }
    if (isTomorrow(date)) return { text: '明天', color: 'text-amber-500' }
    if (isPast(date)) return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-red-500' }
    return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-[var(--text-tertiary)]' }
  }

  const dateInfo = formatDate(task.due_date)

  const handleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.checkbox-circle') || (e.target as HTMLElement).closest('button')) {
      return
    }
    selectTask(task)
  }

  return (
    <div>
      <div
        onClick={handleClick}
        className={`task-item group flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
          isSelected
            ? 'bg-[var(--accent-light)]'
            : 'hover:bg-[var(--hover)]'
        } ${task.is_completed ? 'opacity-60' : ''}`}
      >
        {/* Expand button */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)]"
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Checkbox */}
        <div
          className={`checkbox-circle ${task.is_completed ? 'checked' : ''}`}
          onClick={(e) => { e.stopPropagation(); toggleComplete(task.id) }}
        >
          {task.is_completed ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </div>

        {/* Title */}
        <span
          className={`flex-1 text-sm truncate ${
            task.is_completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'
          } ${priorityColors[task.priority]}`}
        >
          {task.title}
        </span>

        {/* Priority badge */}
        {task.priority > 0 && (
          <span className={`text-xs font-bold ${priorityColors[task.priority]}`}>
            {priorityLabels[task.priority]}
          </span>
        )}

        {/* Due date */}
        {dateInfo && (
          <span className={`text-xs ${dateInfo.color} flex items-center gap-0.5`}>
            <Calendar size={10} />
            {dateInfo.text}
          </span>
        )}

        {/* Project color indicator */}
        {task.project_color && (
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: task.project_color }}
          />
        )}

        {/* Drag handle */}
        <div className="drag-handle flex-shrink-0">
          <GripVertical size={14} />
        </div>
      </div>

      {/* Subtasks */}
      {expanded && (
        <div className="ml-8 border-l-2 border-[var(--border)] pl-4">
          <SubtaskList parentId={task.id} />
        </div>
      )}
    </div>
  )
}
