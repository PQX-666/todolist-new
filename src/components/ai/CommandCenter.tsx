import { useState, useRef, useCallback } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { aiProcessCommand, aiConfirmCommand, clearConversation, type AIIntent } from '@/ai/router'
import { Sparkles, Loader2, Check, X, Zap, Timer, List } from 'lucide-react'

const intentLabels: Record<AIIntent, string> = {
  create_task: '创建任务',
  plan_day: '规划日程',
  generate_report: '生成报告',
  search: '搜索',
  navigate: '切换视图',
  query: '智能问答',
  decompose: '拆解任务',
  batch_create: '批量创建',
  delete_tasks: '删除任务',
  complete_task: '完成任务',
  update_task: '修改任务',
  create_project: '创建项目',
  manage_tags: '标签管理',
  board_control: '看板操作',
  pomodoro_control: '番茄钟',
  create_timelog: '时间记录',
  batch_update: '批量修改',
  manage_smartlist: '智能列表',
  filter_tasks: '筛选任务',
  compound: '复合指令',
}

const placeholderCycle = [
  '明天下午3点和张开会 #工作 !高',
  '帮我规划今天的工作',
  '这周完成了什么？生成报告',
  '切换到看板视图',
  '买菜、取快递、约健身教练',
  '把所有P3任务改为P2',
  '创建标签#紧急红色，给任务X添加这个标签',
  '开始一个45分钟的番茄钟',
  '记录2小时开发时间到任务',
]

const suggestionGroups: { label: string; icon: JSX.Element; commands: string[] }[] = [
  {
    label: '常用',
    icon: <Sparkles size={10} />,
    commands: ['今天做什么', '创建任务', '本周报告'],
  },
  {
    label: '批量',
    icon: <List size={10} />,
    commands: ['删除所有已完成', '批量创建：A、B、C', '把所有P1改成P2'],
  },
  {
    label: '工具',
    icon: <Timer size={10} />,
    commands: ['开始番茄钟', '记录2小时开发', '创建标签#紧急'],
  },
]

export function CommandCenter() {
  const [input, setInput] = useState('')
  const [state, setState] = useState<'idle' | 'processing' | 'preview'>('idle')
  const [result, setResult] = useState<{ success: boolean; intent: AIIntent; message: string; data?: any; needsConfirm?: boolean; confirmLabel?: string; _params?: Record<string, any> } | null>(null)
  const [compoundProgress, setCompoundProgress] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const aiApiKey = useAIStore((s) => s.apiKey)
  const aiEnabled = useAIStore((s) => s.enabled)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const addToast = useUIStore((s) => s.addToast)
  const currentView = useUIStore((s) => s.currentView)

  const placeholderIdx = Math.floor(Math.random() * placeholderCycle.length)
  const placeholder = placeholderCycle[placeholderIdx] || placeholderCycle[0]

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || !aiEnabled || !aiApiKey) return
    setState('processing')
    setResult(null)
    setCompoundProgress(null)

    try {
      // Estimate if compound
      if (input.trim().length > 20 && (input.includes('并') || input.includes('然后') || input.includes('再'))) {
        setCompoundProgress('正在分析复合指令...')
      }

      const res = await aiProcessCommand(input.trim(), aiApiKey)
      setResult(res)
      setState('preview')
      setCompoundProgress(null)

      if (res.success) {
        addToast(res.message, 'success')
        loadTasks(currentView === 'inbox' ? undefined : currentView)
      } else {
        addToast(res.message, 'error')
      }
    } catch {
      setResult({ success: false, intent: 'query', message: 'AI 处理失败，请检查网络连接' })
      setState('preview')
      setCompoundProgress(null)
      addToast('AI 处理失败', 'error')
    }
  }, [input, aiEnabled, aiApiKey, currentView, loadTasks, addToast])

  const handleAccept = useCallback(async () => {
    if (result?.needsConfirm) {
      setState('processing')
      setCompoundProgress(result.intent === 'compound' ? '正在执行...' : null)
      try {
        const res = await aiConfirmCommand(result, aiApiKey)
        setResult(res)
        setState('preview')
        setCompoundProgress(null)
        if (res.success) {
          addToast(res.message, 'success')
          loadTasks(currentView === 'inbox' ? undefined : currentView)
        } else {
          addToast(res.message, 'error')
        }
      } catch {
        setResult({ success: false, intent: 'query', message: '确认操作失败' })
        setState('preview')
        setCompoundProgress(null)
        addToast('确认操作失败', 'error')
      }
    } else {
      setInput('')
      setState('idle')
      setResult(null)
      inputRef.current?.focus()
    }
  }, [result, aiApiKey, currentView, loadTasks, addToast])

  const handleReject = () => {
    setState('idle')
    setResult(null)
    setCompoundProgress(null)
    inputRef.current?.focus()
  }

  const handleSuggestionClick = (cmd: string) => {
    setInput(cmd)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (state === 'preview') {
        handleAccept()
      } else if (state === 'idle') {
        handleSubmit()
      }
    }
    if (e.key === 'Escape') {
      if (state === 'preview') {
        handleReject()
      } else {
        setInput('')
        // Clear conversation on double Esc
        if (e.ctrlKey || e.metaKey) {
          clearConversation()
          addToast('对话历史已清除', 'info')
        }
      }
    }
  }

  if (!aiEnabled) {
    return null
  }

  return (
    <div className="relative mb-4 animate-fade-in">
      {/* Main input */}
      <div
        className={`cyber-panel-glow transition-all duration-300 ${
          state === 'processing' ? 'animate-glow-pulse' : ''
        }`}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          {/* Icon */}
          <div className="flex-shrink-0">
            {state === 'processing' ? (
              <Loader2 size={20} className="text-[var(--accent-cyan)] animate-spin" />
            ) : (
              <Sparkles size={20} className="text-[var(--accent-cyan)] animate-neon-flicker" />
            )}
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={state === 'idle' ? placeholder : ''}
            disabled={state === 'processing'}
            data-ai-command
            className="flex-1 bg-transparent outline-none text-[var(--text-primary)] font-mono text-sm placeholder:text-[var(--text-tertiary)] placeholder:font-mono"
            autoFocus
          />

          {/* Submit button */}
          {state === 'idle' && input.trim() && (
            <button
              onClick={handleSubmit}
              className="flex-shrink-0 px-3 py-1 rounded bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/30 text-[var(--accent-cyan)] text-xs font-mono hover:bg-[var(--accent-cyan)]/20 hover:shadow-[0_0_10px_rgba(0,240,255,0.2)] transition-all"
            >
              执行
            </button>
          )}

          {/* Processing indicator */}
          {state === 'processing' && (
            <span className="flex-shrink-0 text-xs font-mono text-[var(--accent-cyan)] animate-pulse">
              {compoundProgress || '处理中...'}
            </span>
          )}
        </div>

        {/* Hint bar */}
        {state === 'idle' && (
          <div className="flex items-center gap-2 px-4 pb-2 text-[10px] font-mono text-[var(--text-tertiary)]">
            <Zap size={10} className="text-[var(--accent-magenta)]" />
            <span>AI 命令中心</span>
            <span className="text-[var(--text-tertiary)]/50">|</span>
            <span>Enter 执行</span>
            <span className="text-[var(--text-tertiary)]/50">|</span>
            <span>Esc 取消</span>
            <span className="text-[var(--text-tertiary)]/50">|</span>
            <span>Ctrl+Esc 清对话</span>
          </div>
        )}
      </div>

      {/* Suggestion chips */}
      {state === 'idle' && !input.trim() && (
        <div className="mt-2 space-y-1.5">
          {suggestionGroups.map((group) => (
            <div key={group.label} className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center gap-0.5 min-w-10">
                {group.icon}
                {group.label}
              </span>
              {group.commands.map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => handleSuggestionClick(cmd)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono text-[var(--text-secondary)] bg-[var(--hover)] border border-[var(--border)] hover:bg-[var(--accent-light)] hover:text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)]/30 transition-all"
                >
                  {cmd}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Result preview */}
      {state === 'preview' && result && (
        <div className="mt-2 cyber-panel p-4 animate-scale-in">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  result.success ? 'bg-[var(--accent-green)] shadow-[0_0_6px_rgba(0,255,65,0.5)]' : 'bg-[var(--accent-red)] shadow-[0_0_6px_rgba(255,51,51,0.5)]'
                }`}
              />
              <span className="text-xs font-mono text-[var(--accent-cyan)]">
                {intentLabels[result.intent] || 'AI 响应'}
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">{result.message}</span>
            </div>
            <div className="flex items-center gap-1">
              {result.needsConfirm ? (
                <>
                  <button
                    onClick={handleAccept}
                    className="px-3 py-1.5 rounded bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/50 text-[var(--accent-cyan)] text-xs font-mono hover:bg-[var(--accent-cyan)]/20 hover:shadow-[0_0_10px_rgba(0,240,255,0.3)] transition-all"
                  >
                    {result.confirmLabel || '确认'}
                  </button>
                  <button
                    onClick={handleReject}
                    className="px-3 py-1.5 rounded bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/30 text-[var(--accent-red)] text-xs font-mono hover:bg-[var(--accent-red)]/20 transition-all"
                  >
                    取消
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleAccept}
                    className="p-1.5 rounded hover:bg-[var(--accent-green)]/10 text-[var(--accent-green)] transition-colors"
                    title="确认"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={handleReject}
                    className="p-1.5 rounded hover:bg-[var(--accent-red)]/10 text-[var(--accent-red)] transition-colors"
                    title="取消"
                  >
                    <X size={16} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Compound result */}
          {result.intent === 'compound' && result.data?.results && (
            <div className="space-y-1 mt-2">
              <div className="text-[10px] font-mono text-[var(--text-tertiary)] mb-1">执行详情</div>
              {(result.data.results as string[]).map((r, i) => (
                <div
                  key={i}
                  className={`text-xs font-mono px-2 py-1 rounded ${
                    r.startsWith('✓')
                      ? 'text-[var(--success)] bg-[var(--success)]/5'
                      : 'text-[var(--danger)] bg-[var(--danger)]/5'
                  }`}
                >
                  {r}
                </div>
              ))}
            </div>
          )}

          {/* Plan day result */}
          {result.intent === 'plan_day' && result.data && (
            <div className="space-y-2">
              <p className="text-sm font-mono text-[var(--accent-magenta)]">{result.data.summary}</p>
              {result.data.suggestions?.map((s: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[var(--accent-cyan)] tabular-nums w-12">{s.time}</span>
                  <span className="text-[var(--text-primary)]">{s.task}</span>
                  <span className="text-[var(--text-tertiary)]">— {s.reason}</span>
                </div>
              ))}
              {result.data.tip && (
                <p className="text-xs font-mono text-[var(--accent-amber)] mt-2">💡 {result.data.tip}</p>
              )}
            </div>
          )}

          {/* Report result */}
          {result.intent === 'generate_report' && result.data && (
            <div className="space-y-2">
              <p className="text-sm font-mono text-[var(--text-primary)]">{result.data.summary}</p>
              {result.data.highlights?.length > 0 && (
                <div className="space-y-1">
                  <span className="text-xs font-mono text-[var(--accent-magenta)]">亮点</span>
                  {result.data.highlights.map((h: string, i: number) => (
                    <p key={i} className="text-xs font-mono text-[var(--text-primary)]">▸ {h}</p>
                  ))}
                </div>
              )}
              {result.data.timeAnalysis && (
                <p className="text-xs font-mono text-[var(--text-secondary)]">{result.data.timeAnalysis}</p>
              )}
              {result.data.suggestion && (
                <p className="text-xs font-mono text-[var(--accent-cyan)]">💡 {result.data.suggestion}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
