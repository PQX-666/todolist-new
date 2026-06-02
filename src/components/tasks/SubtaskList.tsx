import { useEffect, useState } from 'react'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { ContextMenu } from '../common/ContextMenu'
import type { ContextMenuAction } from '../common/ContextMenu'
import { CheckCircle2 } from 'lucide-react'

interface Props {
  parentId: string
}

export function SubtaskList({ parentId }: Props) {
  const subtasks = useTaskStore((s) => s.subtasks[parentId] || [])
  const loadSubtasks = useTaskStore((s) => s.loadSubtasks)

  useEffect(() => {
    loadSubtasks(parentId)
  }, [parentId])

  return (
    <div className="space-y-0.5">
      {subtasks.map((subtask) => (
        <SubtaskItem key={subtask.id} task={subtask} />
      ))}
    </div>
  )
}

function SubtaskItem({ task }: { task: Task }) {
  const toggleComplete = useTaskStore((s) => s.toggleComplete)
  const selectTask = useTaskStore((s) => s.selectTask)
  const deleteTask = useTaskStore((s) => s.deleteTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)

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
        { label: '明天', onClick: () => {
          const d = new Date(); d.setDate(d.getDate() + 1)
          updateTask(task.id, { due_date: d.toISOString().split('T')[0] })
        }},
        { label: '清除日期', onClick: () => updateTask(task.id, { due_date: null }) },
      ],
    },
    { label: '-', onClick: () => {} },
    { label: '打开详情', onClick: () => selectTask(task) },
    { label: '删除', onClick: () => deleteTask(task.id), danger: true },
  ]

  return (
    <>
      <div
        onClick={() => selectTask(task)}
        onContextMenu={(e) => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY }) }}
        className="group flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--hover)] cursor-pointer text-sm transition-colors"
      >
        <div
          className={`checkbox-circle ${task.is_completed ? 'checked' : ''}`}
          onClick={(e) => { e.stopPropagation(); toggleComplete(task.id) }}
        >
          {task.is_completed ? (
            <CheckCircle2 size={12} className="text-white" />
          ) : null}
        </div>
        <span className={`flex-1 truncate ${task.is_completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'}`}>
          {task.title}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); selectTask(task) }}
          className="opacity-0 group-hover:opacity-100 text-[var(--text-tertiary)] hover:text-[var(--accent)] p-0.5 transition-all"
          title="打开详情"
        >
          →
        </button>
      </div>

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
}
