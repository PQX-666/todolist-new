import { useState } from 'react'
import { useTimeLogStore } from '@/stores/timeLogStore'
import type { TimeLog, Task } from '@/types'
import { X, Clock } from 'lucide-react'

interface Props {
  log: TimeLog | null
  date: string
  tasks: Task[]
  onClose: () => void
  defaultHour?: number
}

export function TimeEntryForm({ log, date, tasks, onClose, defaultHour }: Props) {
  const { createLog, updateLog } = useTimeLogStore()
  const initStart = log?.start_hour ?? defaultHour ?? new Date().getHours()
  const initEnd = log?.end_hour ?? (defaultHour != null ? Math.min(defaultHour + 1, 23) : Math.min(new Date().getHours() + 1, 23))
  const [description, setDescription] = useState(log?.description || '')
  const [startHour, setStartHour] = useState<number>(initStart)
  const [endHour, setEndHour] = useState<number>(initEnd)
  const [taskId, setTaskId] = useState<string>(log?.task_id || '')
  const isEditing = !!log

  const durationMinutes = (endHour - startHour) * 60

  const handleSubmit = async () => {
    if (!description.trim()) return
    const data = {
      description: description.trim(),
      start_hour: startHour,
      end_hour: endHour,
      duration_minutes: durationMinutes,
      task_id: taskId || null,
      log_date: date,
      source: 'manual',
    }
    if (isEditing) {
      await updateLog(log!.id, data)
    } else {
      await createLog(data)
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-[var(--bg-primary)] rounded-xl shadow-2xl p-5 w-96 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {isEditing ? '编辑记录' : '添加时间记录'}
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)]">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          {/* Description */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">做了什么</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="例如：写项目需求文档、修复登录Bug..."
              rows={2}
              autoFocus
              className="w-full text-sm px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] resize-none focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">开始时间</label>
              <select
                value={startHour}
                onChange={(e) => setStartHour(parseInt(e.target.value))}
                className="w-full text-sm px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">结束时间</label>
              <select
                value={endHour}
                onChange={(e) => setEndHour(parseInt(e.target.value))}
                className="w-full text-sm px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i} disabled={i <= startHour && i !== startHour}>
                    {String(i).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Duration display */}
          <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
            <Clock size={12} />
            <span>时长：{durationMinutes} 分钟</span>
          </div>

          {/* Task association */}
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">关联任务（可选）</label>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="w-full text-sm px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              <option value="">无关联任务</option>
              {tasks.filter(t => !t.is_completed).map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs rounded-lg bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--hover)] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-1.5 text-xs rounded-lg bg-[var(--accent)] text-white hover:opacity-90 transition-opacity font-medium"
          >
            {isEditing ? '保存' : '添加'}
          </button>
        </div>
      </div>
    </div>
  )
}
