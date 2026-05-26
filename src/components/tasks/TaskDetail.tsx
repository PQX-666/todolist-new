import { useState, useEffect } from 'react'
import type { Task, Tag } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { DatePicker } from './DatePicker'
import { SubtaskList } from './SubtaskList'
import { TaskForm } from './TaskForm'
import { RecurringSelect } from './RecurringSelect'
import { PrioritySelect } from '../common/PrioritySelect'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { X, Trash2, Calendar, Flag, FolderOpen, Clock } from 'lucide-react'

interface Props {
  task: Task
}

export function TaskDetail({ task }: Props) {
  const { selectTask, updateTask, deleteTask, loadSubtasks } = useTaskStore()
  const projects = useProjectStore((s) => s.projects)
  const [title, setTitle] = useState(task.title)
  const [note, setNote] = useState(task.note)
  const [showDelete, setShowDelete] = useState(false)
  const [tagIds, setTagIds] = useState<string[]>([])
  const [allTags, setAllTags] = useState<Tag[]>([])

  useEffect(() => {
    setTitle(task.title)
    setNote(task.note)
    loadSubtasks(task.id)
    window.api.tags.getForTask(task.id).then(setTagIds)
    window.api.tags.getAll().then(setAllTags)
  }, [task.id])

  const handleTitleSave = () => {
    if (title.trim() && title !== task.title) {
      updateTask(task.id, { title: title.trim() })
    }
  }

  const handleNoteSave = () => {
    if (note !== task.note) {
      updateTask(task.id, { note })
    }
  }

  const handleDateChange = (date: string | null) => {
    updateTask(task.id, { due_date: date })
  }

  const handlePriorityChange = (priority: number) => {
    updateTask(task.id, { priority })
  }

  const handleProjectChange = (projectId: string | null) => {
    updateTask(task.id, { project_id: projectId })
  }

  const handleTagToggle = async (tagId: string) => {
    const newIds = tagIds.includes(tagId) ? tagIds.filter(id => id !== tagId) : [...tagIds, tagId]
    setTagIds(newIds)
    await window.api.tags.setForTask(task.id, newIds)
  }

  const handleRecurringChange = (data: { is_recurring: number; recurring_type: string | null; recurring_interval: number }) => {
    updateTask(task.id, data)
  }

  const handleDelete = async () => {
    await deleteTask(task.id)
    setShowDelete(false)
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[var(--text-tertiary)] tracking-wide">任务详情</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowDelete(true)}
            className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-colors"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => selectTask(null)}
            className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Title */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleSave}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleTitleSave() } }}
        className="w-full text-base font-semibold mb-4 px-2 py-1 rounded border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] transition-colors bg-transparent text-[var(--text-primary)]"
      />

      {/* Meta fields */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 text-sm">
          <Calendar size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <DatePicker value={task.due_date} onChange={handleDateChange} />
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Flag size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <PrioritySelect value={task.priority} onChange={handlePriorityChange} />
        </div>

        <div className="flex items-center gap-2 text-sm">
          <FolderOpen size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <select
            value={task.project_id || ''}
            onChange={(e) => handleProjectChange(e.target.value || null)}
            className="flex-1 text-sm bg-[var(--bg-primary)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            <option value="">无项目</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <RecurringSelect
          isRecurring={task.is_recurring}
          recurringType={task.recurring_type}
          recurringInterval={task.recurring_interval}
          onChange={handleRecurringChange}
        />

        <div className="flex items-start gap-2 text-sm">
          <span className="text-[var(--text-tertiary)] mt-1 text-xs">#</span>
          <div className="flex flex-wrap gap-1">
            {allTags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => handleTagToggle(tag.id)}
                className={`text-xs px-2 py-0.5 rounded-full transition-all ${
                  tagIds.includes(tag.id)
                    ? 'text-white shadow-sm'
                    : 'text-[var(--text-secondary)] bg-[var(--bg-primary)] border border-[var(--border)] hover:border-[var(--accent)]'
                }`}
                style={tagIds.includes(tag.id) ? { backgroundColor: tag.color } : {}}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Note */}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={handleNoteSave}
        placeholder="添加备注..."
        rows={3}
        className="w-full text-sm px-2 py-1.5 rounded border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] transition-colors bg-transparent resize-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
      />

      <div className="border-t border-[var(--border)] my-4" />

      {/* Subtasks */}
      <div>
        <h4 className="text-xs font-medium text-[var(--text-secondary)] mb-2">子任务</h4>
        <SubtaskList parentId={task.id} />
        <div className="mt-2">
          <TaskForm parentId={task.id} placeholder="添加子任务..." />
        </div>
      </div>

      {showDelete && (
        <ConfirmDialog
          title="删除任务"
          message="确定要删除这个任务吗？此操作不可撤销。"
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  )
}
