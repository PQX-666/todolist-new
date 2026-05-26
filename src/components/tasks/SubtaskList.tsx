import { useEffect } from 'react'
import type { Task } from '@/types'
import { useTaskStore } from '@/stores/taskStore'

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

  return (
    <div
      onClick={() => selectTask(task)}
      className="group flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--hover)] cursor-pointer text-sm transition-colors"
    >
      <div
        className={`checkbox-circle w-4 h-4 ${task.is_completed ? 'checked' : ''}`}
        onClick={(e) => { e.stopPropagation(); toggleComplete(task.id) }}
      >
        {task.is_completed ? (
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </div>
      <span className={`flex-1 truncate ${task.is_completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'}`}>
        {task.title}
      </span>
    </div>
  )
}
