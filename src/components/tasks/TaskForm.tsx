import { useState, useRef, useCallback } from 'react'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useAIStore } from '@/stores/aiStore'
import { parseNaturalLanguage } from '@/utils/nlp'
import { aiParseTask } from '@/ai/parser'
import { Zap, Sparkles } from 'lucide-react'

interface Props {
  parentId: string | null
  projectId?: string | null
  placeholder?: string
}

export function TaskForm({ parentId, projectId, placeholder = '添加任务，支持自然语言...' }: Props) {
  const [title, setTitle] = useState('')
  const [showNlpHint, setShowNlpHint] = useState(false)
  const [showProjectPicker, setShowProjectPicker] = useState(false)
  const [projectFilter, setProjectFilter] = useState('')
  const [pickerIndex, setPickerIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const createTask = useTaskStore((s) => s.createTask)
  const projects = useProjectStore((s) => s.projects)

  const nonInboxProjects = projects.filter(p => !p.is_inbox)
  const filteredProjects = projectFilter
    ? nonInboxProjects.filter(p => p.name.toLowerCase().includes(projectFilter.toLowerCase()))
    : nonInboxProjects
  const aiApiKey = useAIStore((s) => s.apiKey)
  const aiEnabled = useAIStore((s) => s.enabled)

  const handleSubmit = useCallback(async () => {
    if (!title.trim()) return

    let parsed: { title: string; dueDate: string | null; priority: number; projectName: string | null }
    if (aiEnabled && aiApiKey) {
      // Use AI parsing
      const aiResult = await aiParseTask(title.trim(), aiApiKey)
      parsed = {
        title: aiResult.title || title.trim(),
        dueDate: aiResult.dueDate,
        priority: aiResult.priority,
        projectName: aiResult.projectName,
      }
    } else {
      // Fallback to regex NLP
      const nlpResult = parseNaturalLanguage(title.trim())
      parsed = {
        title: nlpResult.title || title.trim(),
        dueDate: nlpResult.dueDate,
        priority: nlpResult.priority,
        projectName: nlpResult.projectName,
      }
    }

    let resolvedProjectId = projectId || null
    if (parsed.projectName && !resolvedProjectId) {
      const match = projects.find(
        p => p.name.toLowerCase() === parsed.projectName!.toLowerCase()
      )
      if (match) resolvedProjectId = match.id
    }

    const task = await createTask({
      title: parsed.title || title.trim(),
      priority: parsed.priority,
      due_date: parsed.dueDate,
      project_id: resolvedProjectId,
      parent_id: parentId,
    })
    if (task) {
      setTitle('')
      setShowNlpHint(false)
      setShowProjectPicker(false)
      inputRef.current?.focus()
    }
  }, [title, projectId, parentId, createTask, projects, aiEnabled, aiApiKey])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setTitle(val)

    // Check for NLP hint triggers
    const triggers = val.includes('#') || val.includes('!') || val.includes('周') || val.includes('今天') || val.includes('明天')
    setShowNlpHint(triggers)

    // Check for project picker trigger: # followed by text
    const hashIdx = val.lastIndexOf('#')
    if (hashIdx >= 0 && !val.slice(hashIdx).includes(' ')) {
      const filter = val.slice(hashIdx + 1)
      setProjectFilter(filter)
      setShowProjectPicker(true)
      setPickerIndex(0)
    } else {
      setShowProjectPicker(false)
    }
  }

  const selectProject = (projectName: string) => {
    const hashIdx = title.lastIndexOf('#')
    const newTitle = title.slice(0, hashIdx) + '#' + projectName + ' '
    setTitle(newTitle)
    setShowProjectPicker(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showProjectPicker && filteredProjects.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setPickerIndex((prev) => (prev + 1) % filteredProjects.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setPickerIndex((prev) => (prev - 1 + filteredProjects.length) % filteredProjects.length)
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        selectProject(filteredProjects[pickerIndex].name)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setShowProjectPicker(false)
        return
      }
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[var(--glass-bg)] backdrop-blur-sm border border-[var(--glass-border)] focus-within:border-[var(--accent-cyan)] focus-within:shadow-[0_0_15px_rgba(0,240,255,0.2)] focus-within:bg-[var(--bg-primary)]/60 transition-all duration-200">
        <Sparkles size={16} className="text-[var(--accent-cyan)] flex-shrink-0 animate-neon-flicker" />
        <input
          ref={inputRef}
          data-quick-add
          type="text"
          value={title}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            const triggers = title.includes('#') || title.includes('!') || title.includes('周') || title.includes('今天')
            setShowNlpHint(triggers)
          }}
          onBlur={() => setTimeout(() => { setShowNlpHint(false); setShowProjectPicker(false) }, 200)}
          placeholder={placeholder}
          className="flex-1 text-sm bg-transparent outline-none placeholder:text-[var(--text-tertiary)] text-[var(--text-primary)]"
        />
        <button
          type="button"
          onClick={() => setShowNlpHint(!showNlpHint)}
          className="p-1 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors"
          title={aiEnabled ? 'AI 智能解析已启用' : '自然语言帮助'}
        >
          {aiEnabled ? <Sparkles size={14} className="text-amber-400" /> : <Zap size={14} />}
        </button>
      </div>

      {/* Project picker dropdown */}
      {showProjectPicker && filteredProjects.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-50 animate-scale-in max-h-44 overflow-y-auto">
          {filteredProjects.map((p, i) => (
            <button
              key={p.id}
              onMouseDown={(e) => { e.preventDefault(); selectProject(p.name) }}
              onMouseEnter={() => setPickerIndex(i)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
                i === pickerIndex
                  ? 'bg-[var(--accent-light)] text-[var(--accent)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--hover)]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
              <span>#{p.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* NLP Hint */}
      {showNlpHint && !showProjectPicker && (
        <div className="absolute left-0 right-0 top-full mt-1 p-3 bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg shadow-lg z-50 text-xs space-y-1.5 animate-scale-in">
          <p className="text-[var(--text-secondary)] font-semibold mb-1">智能识别：</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-purple-900/20 text-purple-400 px-1.5 py-0.5 rounded text-[10px] font-medium">#项目名</span> 自动归类，输入 <span className="inline-block bg-purple-900/20 text-purple-400 px-1.5 py-0.5 rounded text-[10px] font-medium">#</span> 触发补全</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-red-900/20 text-red-400 px-1.5 py-0.5 rounded text-[10px] font-medium">!高 !中 !低</span> 设置优先级</p>
          <p className="text-[var(--text-primary)]"><span className="inline-block bg-amber-900/20 text-amber-400 px-1.5 py-0.5 rounded text-[10px] font-medium">今天/明天/周五</span> 设置截止日期</p>
          <p className="text-[var(--text-tertiary)] mt-1">示例：买菜 #生活 !中 明天</p>
        </div>
      )}
    </div>
  )
}
