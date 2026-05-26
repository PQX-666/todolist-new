import { useState, useRef } from 'react'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { parseNaturalLanguage } from '@/utils/nlp'
import { Plus, Zap } from 'lucide-react'

interface Props {
  parentId: string | null
  projectId?: string | null
  placeholder?: string
}

export function TaskForm({ parentId, projectId, placeholder = '添加任务，支持自然语言...' }: Props) {
  const [title, setTitle] = useState('')
  const [showNlpHint, setShowNlpHint] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const createTask = useTaskStore((s) => s.createTask)
  const projects = useProjectStore((s) => s.projects)

  const handleSubmit = async () => {
    if (!title.trim()) return
    const parsed = parseNaturalLanguage(title.trim())

    // Resolve project name to id
    let resolvedProjectId = projectId || null
    if (parsed.projectName && !resolvedProjectId) {
      const match = projects.find(
        p => p.name.toLowerCase() === parsed.projectName!.toLowerCase()
      )
      if (match) resolvedProjectId = match.id
    }

    await createTask({
      title: parsed.title || title.trim(),
      priority: parsed.priority,
      due_date: parsed.dueDate,
      project_id: resolvedProjectId,
      parent_id: parentId,
    })
    setTitle('')
    setShowNlpHint(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleSubmit() }
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-transparent focus-within:border-[var(--accent)] focus-within:bg-[var(--bg-primary)] transition-all duration-200 shadow-sm">
        <Plus size={16} className="text-[var(--text-tertiary)] flex-shrink-0" />
        <input
          ref={inputRef}
          data-quick-add
          type="text"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setShowNlpHint(e.target.value.includes('#') || e.target.value.includes('!') || e.target.value.includes('周') || e.target.value.includes('今天') || e.target.value.includes('明天')) }}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowNlpHint(!!title && (title.includes('#') || title.includes('!') || title.includes('周') || title.includes('今天')))}
          onBlur={() => setTimeout(() => setShowNlpHint(false), 200)}
          placeholder={placeholder}
          className="flex-1 text-sm bg-transparent outline-none placeholder:text-[var(--text-tertiary)] text-[var(--text-primary)]"
        />
        <button
          type="button"
          onClick={() => setShowNlpHint(!showNlpHint)}
          className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors"
          title="自然语言帮助"
        >
          <Zap size={14} />
        </button>
      </div>

      {/* NLP Hint */}
      {showNlpHint && (
        <div className="absolute left-0 right-0 top-full mt-1 p-3 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg z-50 text-xs space-y-1">
          <p className="text-[var(--text-secondary)] font-medium mb-1">智能识别：</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-1 rounded">#项目名</span> 自动归类到项目</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-1 rounded">!高 !中 !低</span> 设置优先级</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 px-1 rounded">今天/明天/周五</span> 设置截止日期</p>
          <p className="text-[var(--text-tertiary)] mt-1">示例：买菜 #生活 !中 明天</p>
        </div>
      )}
    </div>
  )
}
