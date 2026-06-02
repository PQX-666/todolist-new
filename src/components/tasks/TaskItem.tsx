import { useState, memo } from 'react'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { usePomodoroStore } from '@/stores/pomodoroStore'
import { SubtaskList } from './SubtaskList'
import { ContextMenu } from '../common/ContextMenu'
import type { ContextMenuAction } from '../common/ContextMenu'
import { Calendar, GripVertical, ChevronDown, ChevronRight, Play, CheckCircle2 } from 'lucide-react'
import { format, isToday, isTomorrow, isPast, addDays } from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface Props {
  task: Task
}

export const TaskItem = memo(function TaskItem({ task }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [flashing, setFlashing] = useState(false)
  const toggleComplete = useTaskStore((s) => s.toggleComplete)
  const selectTask = useTaskStore((s) => s.selectTask)
  const selectedTask = useTaskStore((s) => s.selectedTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const projects = useProjectStore((s) => s.projects)
  const { setPomodoroOpen } = useUIStore()
  const pomodoroSetTaskId = usePomodoroStore((s) => s.setTaskId)
  const pomodoroStart = usePomodoroStore((s) => s.startTimer)

  const isSelected = selectedTask?.id === task.id

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    if (isToday(date)) return { text: '今天', color: 'text-[var(--success)]' }
    if (isTomorrow(date)) return { text: '明天', color: 'text-[var(--warning)]' }
    if (isPast(date)) return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-[var(--danger)]' }
    return { text: format(date, 'M月d日', { locale: zhCN }), color: 'text-[var(--text-tertiary)]' }
  }

  const dateInfo = formatDate(task.due_date)

  const handleCheck = (e: React.MouseEvent) => {
    e.stopPropagation()
    // Trigger bounce on checkbox
    const cb = (e.currentTarget as HTMLElement).querySelector('.checkbox-circle')
    cb?.classList.add('bounce')
    setFlashing(true)
    toggleComplete(task.id)
    setTimeout(() => {
      cb?.classList.remove('bounce')
      setFlashing(false)
    }, 400)
  }

  const handleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.checkbox-circle') || (e.target as HTMLElement).closest('button')) return
    selectTask(task)
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }

  const handleQuickPomodoro = (e: React.MouseEvent) => {
    e.stopPropagation()
    pomodoroSetTaskId(task.id)
    setPomodoroOpen(true)
    setTimeout(() => pomodoroStart(), 200)
  }

  const today = new Date().toISOString().split('T')[0]

  const menuItems: ContextMenuAction[] = [
    { label: task.is_completed ? '取消完成' : '完成', onClick: () => toggleComplete(task.id) },
    { label: '-', onClick: () => {} },
    {
      label: '优先级',
      onClick: () => {},
      children: [
        { label: '高', onClick: () => updateTask(task.id, { priority: 3 }) },
        { label: '中', onClick: () => updateTask(task.id, { priority: 2 }) },
        { label: '低', onClick: () => updateTask(task.id, { priority: 1 }) },
        { label: '无', onClick: () => updateTask(task.id, { priority: 0 }) },
      ],
    },
    {
      label: '截止日期',
      onClick: () => {},
      children: [
        { label: '今天', onClick: () => updateTask(task.id, { due_date: today }) },
        { label: '明天', onClick: () => updateTask(task.id, { due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd') }) },
        { label: '下周一', onClick: () => {
          const d = new Date(); d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7 || 7))
          updateTask(task.id, { due_date: format(d, 'yyyy-MM-dd') })
        }},
        { label: '清除日期', onClick: () => updateTask(task.id, { due_date: null }) },
      ],
    },
    {
      label: '移动到项目',
      onClick: () => {},
      children: [
        { label: '无项目', onClick: () => updateTask(task.id, { project_id: null }) },
        ...projects.filter(p => !p.is_inbox).map(p => ({
          label: p.name,
          onClick: () => updateTask(task.id, { project_id: p.id }),
        })),
      ],
    },
    { label: '-', onClick: () => {} },
    { label: '删除', onClick: () => useTaskStore.getState().deleteTask(task.id), danger: true },
  ]

  return (
    <>
      <div
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        role="listitem"
        aria-label={`${task.is_completed ? '已完成' : '未完成'}：${task.title}`}
        aria-selected={isSelected}
        className={`task-item group flex items-center gap-2 px-3 py-2.5 cursor-pointer ${
          isSelected ? 'bg-[var(--accent-light)] ring-1 ring-[var(--accent-cyan)]/40 shadow-[0_0_10px_rgba(0,240,255,0.08)]' : ''
        } ${task.is_completed ? 'opacity-60' : ''} ${flashing ? 'complete-flash' : ''}`}
      >
        {/* Expand */}
        <button
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? '折叠子任务' : '展开子任务'}
          className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] flex-shrink-0"
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Checkbox */}
        <div
          role="checkbox"
          aria-checked={task.is_completed ? 'true' : 'false'}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); handleCheck(e as unknown as React.MouseEvent) } }}
          className={`checkbox-circle flex-shrink-0 ${task.is_completed ? 'checked' : ''}`}
          onClick={handleCheck}
        >
          {task.is_completed && (
            <CheckCircle2 size={20} className="text-white" />
          )}
        </div>

        {/* Title */}
        <span className={`flex-1 text-sm truncate ${
          task.is_completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'
        } ${task.priority === 3 ? 'font-semibold' : task.priority === 2 ? 'font-medium' : ''}`}>
          {task.title}
        </span>

        {/* Quick pomodoro button */}
        {!task.is_completed && (
          <button
            onClick={handleQuickPomodoro}
            className="p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-[var(--accent-light)] text-[var(--accent)] transition-all flex-shrink-0"
            title="开始专注"
          >
            <Play size={13} />
          </button>
        )}

        {/* Priority dot */}
        {task.priority > 0 && (
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{
            backgroundColor: task.priority === 3 ? 'var(--priority-high)' : task.priority === 2 ? 'var(--priority-mid)' : 'var(--priority-low)'
          }} />
        )}

        {/* Due date */}
        {dateInfo && (
          <span className={`text-xs ${dateInfo.color} flex items-center gap-0.5 flex-shrink-0`}>
            <Calendar size={10} />
            {dateInfo.text}
          </span>
        )}

        {/* Project dot */}
        {task.project_color && (
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: task.project_color }} />
        )}

        {/* Drag handle */}
        <div className="drag-handle flex-shrink-0"><GripVertical size={14} /></div>
      </div>

      {expanded && (
        <div className="ml-8 border-l-2 border-[var(--border)] pl-4">
          <SubtaskList parentId={task.id} />
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={menuItems}
          onClose={() => setContextMenu(null)}
        />
      )}
    </>
  )
})
