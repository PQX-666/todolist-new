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
import { TagBadge } from '../tags/TagBadge'
import { X, Trash2, Calendar, Clock, Flag, FolderOpen, Play } from 'lucide-react'
import { useAIStore } from '@/stores/aiStore'
import { decomposeAndCreate } from '@/ai/decomposer'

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
    if (window.api) {
      window.api.tags.getForTask(task.id).then(tags => setTagIds(tags.map(t => t.id))).catch((err: unknown) => {
        console.error('[TaskDetail] Failed to load tags for task:', err)
      })
      window.api.tags.getAll().then(setAllTags).catch((err: unknown) => {
        console.error('[TaskDetail] Failed to load all tags:', err)
      })
    }
  }, [task.id])

  // Esc to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { selectTask(null) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleTitleSave = () => {
    if (title.trim() && title !== task.title) updateTask(task.id, { title: title.trim() })
  }

  const handleNoteSave = () => {
    if (note !== task.note) updateTask(task.id, { note })
  }

  const handleDateChange = (date: string | null) => updateTask(task.id, { due_date: date })
  const handleStartDateChange = (date: string | null) => updateTask(task.id, { start_date: date })
  const handlePriorityChange = (priority: number) => updateTask(task.id, { priority })
  const handleProjectChange = (projectId: string | null) => updateTask(task.id, { project_id: projectId })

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
    selectTask(null)
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[var(--text-tertiary)] tracking-wide font-medium">任务详情</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowDelete(true)} className="p-1.5 rounded-lg hover:bg-[var(--danger)]/10 text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-colors">
            <Trash2 size={14} />
          </button>
          <button onClick={() => selectTask(null)} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)] transition-colors">
            <X size={16} />
          </button>
        </div>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleSave}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleTitleSave() } }}
        className="w-full text-base font-semibold mb-4 px-2 py-1.5 rounded-lg border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] transition-all bg-transparent text-[var(--text-primary)]"
      />

      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 text-sm">
          <Calendar size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <DatePicker value={task.due_date} onChange={handleDateChange} />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Clock size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <input
            type="time"
            value={task.due_time || ''}
            onChange={(e) => updateTask(task.id, { due_time: e.target.value || null })}
            className="flex-1 text-sm bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Play size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
          <DatePicker value={task.start_date} onChange={handleStartDateChange} placeholder="开始日期（从这天起出现在今天视图中）" />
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
            className="flex-1 text-sm bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition-colors"
          >
            <option value="">无项目</option>
            {projects.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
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
              <TagBadge
                key={tag.id}
                name={tag.name}
                color={tag.color}
                selected={tagIds.includes(tag.id)}
                onClick={() => handleTagToggle(tag.id)}
              />
            ))}
          </div>
        </div>
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={handleNoteSave}
        placeholder="添加备注..."
        rows={3}
        className="w-full text-sm px-2 py-1.5 rounded-lg border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] transition-all bg-transparent resize-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
      />

      <div className="border-t border-[var(--border)] my-4" />

      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-medium text-[var(--text-secondary)]">子任务</h4>
          {useAIStore.getState().enabled && (
            <button
              onClick={async () => {
                const btn = document.getElementById('decompose-btn') as HTMLButtonElement
                if (btn) { btn.disabled = true; btn.innerHTML = '<span class="animate-spin inline-block">⏳</span>' }
                const ok = await decomposeAndCreate(task.id, task.title, useAIStore.getState().apiKey)
                if (btn) { btn.disabled = false; btn.innerHTML = '✨ AI 拆解' }
                if (ok) loadSubtasks(task.id)
              }}
              id="decompose-btn"
              className="text-xs flex items-center gap-1 px-2 py-0.5 rounded text-amber-400 hover:bg-amber-900/20 transition-colors"
            >
              ✨ AI 拆解
            </button>
          )}
        </div>
        <SubtaskList parentId={task.id} />
        <div className="mt-2"><TaskForm parentId={task.id} placeholder="添加子任务..." /></div>
      </div>

      {showDelete && (
        <ConfirmDialog
          title="删除任务"
          message="确定要删除这个任务吗？此操作可撤销（5秒内）。"
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  )
}
