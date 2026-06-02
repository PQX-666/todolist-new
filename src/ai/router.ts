import { chat } from './client'
import { aiParseTask } from './parser'
import { aiPlanDay } from './planner'
import { aiGenerateReport } from './reporter'
import {
  INTENT_CLASSIFY_PROMPT,
  BATCH_CREATE_PROMPT,
  BATCH_UPDATE_PROMPT,
  COMPOUND_PARSE_PROMPT,
} from './prompts'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { useProjectStore } from '@/stores/projectStore'
import { useTagStore } from '@/stores/tagStore'
import { useBoardStore } from '@/stores/boardStore'
import { usePomodoroStore } from '@/stores/pomodoroStore'
// Time log operations use window.api.timelog directly
import { useAIStore } from '@/stores/aiStore'
import type { Task, TimeLog } from '@/types'

export type AIIntent =
  | 'create_task'
  | 'plan_day'
  | 'generate_report'
  | 'search'
  | 'navigate'
  | 'query'
  | 'decompose'
  | 'batch_create'
  | 'delete_tasks'
  | 'complete_task'
  | 'update_task'
  | 'create_project'
  | 'manage_tags'
  | 'board_control'
  | 'pomodoro_control'
  | 'create_timelog'
  | 'batch_update'
  | 'manage_smartlist'
  | 'filter_tasks'
  | 'compound'

export interface IntentResult {
  intent: AIIntent
  params: Record<string, any>
  confidence: number
  response: string
  needsConfirm?: boolean
}

export interface CommandResult {
  success: boolean
  intent: AIIntent
  message: string
  data?: any
  needsConfirm?: boolean
  confirmLabel?: string
  _params?: Record<string, any>
}

// ── Intent Classification ───────────────────────────────────────────

async function classifyIntent(input: string, apiKey: string, contextSummary?: string): Promise<IntentResult> {
  try {
    const today = new Date().toISOString().split('T')[0]
    const systemPrompt = contextSummary
      ? INTENT_CLASSIFY_PROMPT(today) + '\n\n' + contextSummary
      : INTENT_CLASSIFY_PROMPT(today)
    const raw = await chat(apiKey, systemPrompt, input, {
      jsonMode: true,
      maxTokens: 600,
      temperature: 0.1,
    })
    const parsed = JSON.parse(raw)
    return {
      intent: parsed.intent || 'query',
      params: parsed.params || {},
      confidence: parsed.confidence || 0.5,
      response: parsed.response || '收到指令',
      needsConfirm: parsed.needsConfirm || false,
    }
  } catch {
    return {
      intent: 'query',
      params: { question: input },
      confidence: 0.3,
      response: '请再说一遍？',
    }
  }
}

// ── Main Pipeline ────────────────────────────────────────────────────

export async function aiProcessCommand(
  input: string,
  apiKey: string
): Promise<CommandResult> {
  if (!input.trim()) {
    return { success: false, intent: 'query', message: '请输入指令' }
  }

  const ctxSummary = getContextSummary()
  const intentResult = await classifyIntent(input, apiKey, ctxSummary)

  useAIStore.getState().incrementCalls()

  let result: CommandResult

  switch (intentResult.intent) {
    case 'create_task':
      result = await handleCreateTask(input, apiKey); break
    case 'plan_day':
      result = await handlePlanDay(apiKey); break
    case 'generate_report':
      result = await handleGenerateReport(intentResult.params, apiKey); break
    case 'search':
      result = await handleSearch(intentResult.params.query || input); break
    case 'navigate':
      result = await handleNavigate(intentResult.params.target || input); break
    case 'decompose':
      result = await handleDecompose(intentResult, apiKey); break
    case 'batch_create':
      result = await handleBatchCreate(input, apiKey); break
    case 'delete_tasks':
      result = await handleDeleteTasks(intentResult.params); break
    case 'complete_task':
      result = await handleCompleteTask(intentResult.params); break
    case 'update_task':
      result = await handleUpdateTask(intentResult.params, apiKey); break
    case 'create_project':
      result = await handleCreateProject(intentResult.params); break
    case 'manage_tags':
      result = await handleManageTags(intentResult.params); break
    case 'board_control':
      result = await handleBoardControl(intentResult.params); break
    case 'pomodoro_control':
      result = await handlePomodoroControl(intentResult.params); break
    case 'create_timelog':
      result = await handleCreateTimelog(intentResult.params); break
    case 'batch_update':
      result = await handleBatchUpdate(input, apiKey); break
    case 'manage_smartlist':
      result = await handleManageSmartlist(intentResult.params); break
    case 'filter_tasks':
      result = await handleFilterTasks(intentResult.params); break
    case 'compound':
      result = await handleCompound(input, apiKey); break
    case 'query':
    default:
      result = await handleSmartQuery(intentResult, input, apiKey); break
  }

  if (intentResult.params) {
    result._params = intentResult.params
  }

  // Record in conversation history
  addToHistory(input, result)

  return result
}

export async function aiConfirmCommand(
  prevResult: CommandResult,
  apiKey: string,
): Promise<CommandResult> {
  const params = { ...(prevResult._params || {}), confirmed: true }
  let result: CommandResult

  switch (prevResult.intent) {
    case 'delete_tasks':
      result = await handleDeleteTasks(params); break
    case 'complete_task':
      result = await handleCompleteTask(params); break
    case 'update_task':
      result = await handleUpdateTask(params, apiKey); break
    case 'batch_update':
      result = await handleBatchUpdateConfirmed(params, apiKey); break
    case 'manage_tags':
      result = await handleManageTags(params); break
    case 'board_control':
      result = await handleBoardControl(params); break
    case 'manage_smartlist':
      result = await handleManageSmartlist(params); break
    case 'compound':
      result = await handleCompoundConfirmed(prevResult, apiKey); break
    default:
      result = { success: false, intent: prevResult.intent, message: '无法确认该操作' }
  }

  addToHistory('确认执行', result)
  return result
}

// ── Conversation Context ─────────────────────────────────────────────

interface HistoryEntry {
  role: 'user' | 'assistant'
  content: string
  intent?: string
  data?: any
}

const conversationHistory: HistoryEntry[] = []
const MAX_HISTORY = 10
let lastContext: { lastTaskId?: string; lastProjectId?: string; lastTaskTitle?: string } = {}

function addToHistory(input: string, result: CommandResult): void {
  conversationHistory.push({ role: 'user', content: input, intent: result.intent, data: result.data })
  conversationHistory.push({ role: 'assistant', content: result.message })
  if (conversationHistory.length > MAX_HISTORY * 2) {
    conversationHistory.splice(0, 2)
  }
  // Update context
  if (result.data?.id && (result.intent === 'create_task' || result.intent === 'update_task')) {
    lastContext.lastTaskId = result.data.id
    lastContext.lastTaskTitle = result.data.title
  }
  if (result.data?.id && result.intent === 'create_project') {
    lastContext.lastProjectId = result.data.id
  }
}

function getContextSummary(): string {
  const recent = conversationHistory.slice(-6)
  if (recent.length === 0) return ''
  return '最近操作：\n' + recent
    .filter(e => e.role === 'user')
    .map(e => `- 用户说"${e.content}"`)
    .join('\n')
}

export function clearConversation(): void {
  conversationHistory.length = 0
  lastContext = {}
}

// Resolve pronoun references ("它", "那个", "刚才那个任务")
function resolveContextRef(keyword: string): string {
  if (!keyword || keyword.length > 1) return keyword
  const refs = ['它', '这个', '那个', '这', '刚才', '刚才那个']
  if (refs.includes(keyword) || keyword.length <= 1) {
    return lastContext.lastTaskTitle || lastContext.lastTaskId || keyword
  }
  return keyword
}

// ── Handler: Create Task ─────────────────────────────────────────────

async function handleCreateTask(input: string, apiKey: string): Promise<CommandResult> {
  try {
    const parsed = await aiParseTask(input, apiKey, true)
    const taskData: Record<string, any> = {
      title: parsed.title || input.slice(0, 50),
      priority: parsed.priority,
      due_date: parsed.dueDate,
      due_time: parsed.dueTime,
      note: parsed.note || '',
      start_date: (parsed as any).startDate || null,
      stage: (parsed as any).stage || null,
    }

    // Handle recurrence
    const rec = (parsed as any).recurrence
    if (rec) {
      taskData.is_recurring = 1
      taskData.recurring_type = rec.type
      taskData.recurring_interval = rec.interval || 1
      taskData.recurring_days = rec.days || null
    }

    let projectId: string | null = null
    if (parsed.projectName) {
      const projects = useProjectStore.getState().projects
      const match = projects.find(
        p => p.name.toLowerCase() === parsed.projectName!.toLowerCase()
      )
      if (match) projectId = match.id
    }

    const task = await useTaskStore.getState().createTask({
      ...taskData,
      project_id: projectId,
    })

    // Handle tags
    if (parsed.tagNames && parsed.tagNames.length > 0) {
      await assignTagsToTask(task!.id, parsed.tagNames)
    }

    // Auto-decompose long titles
    if (parsed.title && parsed.title.length > 15) {
      try {
        const { decomposeAndCreate } = await import('./decomposer')
        await decomposeAndCreate(task!.id, parsed.title, apiKey)
      } catch (err) {
        console.error('[AI Router] Auto-decompose failed:', err)
      }
    }

    return {
      success: true,
      intent: 'create_task',
      message: `任务「${parsed.title || input.slice(0, 20)}」已创建`,
      data: task,
    }
  } catch {
    return { success: false, intent: 'create_task', message: '任务创建失败' }
  }
}

// ── Handler: Plan Day ────────────────────────────────────────────────

async function handlePlanDay(apiKey: string): Promise<CommandResult> {
  try {
    const tasks = useTaskStore.getState().tasks.filter(t => !t.is_completed)
    if (tasks.length === 0) {
      return { success: true, intent: 'plan_day', message: '今日暂无待办任务' }
    }
    const plan = await aiPlanDay(tasks.slice(0, 20), apiKey)
    return {
      success: true,
      intent: 'plan_day',
      message: plan?.summary || '规划完成',
      data: plan,
    }
  } catch {
    return { success: false, intent: 'plan_day', message: '规划生成失败' }
  }
}

// ── Handler: Generate Report ─────────────────────────────────────────

async function handleGenerateReport(params: Record<string, any>, apiKey: string): Promise<CommandResult> {
  try {
    const tasks = useTaskStore.getState().tasks.filter(t => t.is_completed)
    const period = params.period || '今日'
    const today = new Date().toISOString().split('T')[0]

    // Determine date range for time logs
    let logDate = today
    if (period.includes('周') || period.includes('week')) {
      const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1)
      logDate = d.toISOString().split('T')[0]
    } else if (period.includes('月') || period.includes('month')) {
      logDate = today.slice(0, 7) + '-01'
    }

    let timeLogs: TimeLog[] = []
    try {
      if (window.api) {
        timeLogs = await window.api.timelog.getByDate(logDate) || []
      }
    } catch (err) {
      console.error('[AI Router] Failed to load timelogs:', err)
    }

    const report = await aiGenerateReport(tasks.slice(0, 30), timeLogs, period, apiKey)
    return {
      success: true,
      intent: 'generate_report',
      message: report?.summary || '报告生成完成',
      data: report,
    }
  } catch {
    return { success: false, intent: 'generate_report', message: '报告生成失败' }
  }
}

// ── Handler: Search ──────────────────────────────────────────────────

async function handleSearch(query: string): Promise<CommandResult> {
  if (!query.trim()) {
    return { success: false, intent: 'search', message: '请输入搜索关键词' }
  }
  const store = useTaskStore.getState()
  await store.searchTasks(query)
  useUIStore.getState().setView('all')
  return {
    success: true,
    intent: 'search',
    message: `搜索「${query}」完成，找到 ${store.tasks.length} 个结果`,
  }
}

// ── Handler: Navigate ────────────────────────────────────────────────

async function handleNavigate(input: string): Promise<CommandResult> {
  const viewMap: Record<string, string> = {
    '收件箱': 'inbox', 'inbox': 'inbox',
    '今天': 'today', 'today': 'today',
    '计划': 'planned', 'planned': 'planned',
    '全部': 'all', 'all': 'all',
    '已完成': 'completed', 'completed': 'completed',
    '看板': 'kanban', 'kanban': 'kanban',
    '日历': 'calendar', 'calendar': 'calendar',
    '统计': 'stats', 'stats': 'stats',
    '日报': 'dailyLog', 'dailyLog': 'dailyLog',
  }
  const target = viewMap[input] || viewMap[Object.keys(viewMap).find(k => input.includes(k)) || ''] || null
  if (target) {
    useUIStore.getState().setView(target as any)
    return { success: true, intent: 'navigate', message: `已切换到${input}` }
  }
  return { success: false, intent: 'navigate', message: `无法识别目标视图：「${input}」` }
}

// ── Handler: Decompose ───────────────────────────────────────────────

async function handleDecompose(intentResult: IntentResult, apiKey: string): Promise<CommandResult> {
  try {
    const taskTitle = intentResult.params.taskTitle || intentResult.params.title
    const taskId = intentResult.params.taskId
    if (!taskTitle && !taskId) {
      return { success: false, intent: 'decompose', message: '请指定要拆解的任务' }
    }
    if (taskId) {
      const { decomposeAndCreate } = await import('./decomposer')
      await decomposeAndCreate(taskId, taskTitle || taskId, apiKey)
    }
    return { success: true, intent: 'decompose', message: '任务拆解完成' }
  } catch {
    return { success: false, intent: 'decompose', message: '拆解失败' }
  }
}

// ── Handler: Batch Create ────────────────────────────────────────────

async function handleBatchCreate(input: string, apiKey: string): Promise<CommandResult> {
  try {
    const raw = await chat(apiKey, BATCH_CREATE_PROMPT, input, {
      jsonMode: true,
      maxTokens: 1500,
      temperature: 0.2,
    })
    const parsed = JSON.parse(raw)
    const tasks = parsed.tasks || []
    let createdCount = 0
    for (const t of tasks) {
      if (!t.title) continue
      let projectId: string | null = null
      if (t.projectName) {
        const projects = useProjectStore.getState().projects
        const match = projects.find(p => p.name.toLowerCase() === t.projectName.toLowerCase())
        if (match) projectId = match.id
      }
      const task = await useTaskStore.getState().createTask({
        title: t.title,
        priority: t.priority || 0,
        due_date: t.dueDate || null,
        due_time: t.dueTime || null,
        project_id: projectId,
        note: t.note || '',
        is_recurring: t.recurrence ? 1 : 0,
        recurring_type: t.recurrence?.type || null,
        recurring_interval: t.recurrence?.interval || 1,
        recurring_days: t.recurrence?.days || null,
      })
      if (task) createdCount++
    }
    return {
      success: true,
      intent: 'batch_create',
      message: `批量创建了 ${createdCount} 个任务`,
    }
  } catch {
    return { success: false, intent: 'batch_create', message: '批量创建失败' }
  }
}

// ── Handler: Delete Tasks ────────────────────────────────────────────

async function handleDeleteTasks(params: Record<string, any>): Promise<CommandResult> {
  const store = useTaskStore.getState()
  const all = params.all === true || params.scope === 'all' || params.scope === '全部'
  const completed = params.scope === 'completed' || params.scope === '已完成'
  const keyword = resolveContextRef(params.keyword || params.title || '')
  const projectName = params.projectName || ''
  const priority = [3, 2, 1].includes(params.priority) ? params.priority : null
  const dateBefore = params.dateBefore || ''

  // Build filtered target list
  let targets = store.tasks

  if (all) {
    targets = store.tasks
  } else if (completed) {
    targets = store.tasks.filter(t => t.is_completed)
  } else if (keyword) {
    targets = store.tasks.filter(t => t.title.toLowerCase().includes(keyword.toLowerCase()))
  } else if (projectName) {
    targets = store.tasks.filter(t => (t.project_name || '').toLowerCase().includes(projectName.toLowerCase()))
  } else if (priority) {
    targets = store.tasks.filter(t => t.priority === priority)
  } else if (dateBefore) {
    targets = store.tasks.filter(t => t.due_date && t.due_date < dateBefore)
  }

  // Apply additional sub-filters
  if (keyword && (projectName || priority !== null)) {
    targets = store.tasks.filter(t => t.title.toLowerCase().includes(keyword.toLowerCase()))
    if (projectName) targets = targets.filter(t => (t.project_name || '').toLowerCase().includes(projectName.toLowerCase()))
    if (priority !== null) targets = targets.filter(t => t.priority === priority)
  }

  if (targets.length === 0) {
    return { success: true, intent: 'delete_tasks', message: '没有符合条件的任务可以删除' }
  }

  if (params.confirmed) {
    // Save undo data before deletion
    const undoData = targets.map(t => ({ ...t }))
    await store.batchDelete(targets.map(t => t.id))
    useUIStore.getState().addToast(`已删除 ${targets.length} 个任务`, 'info', {
      label: '撤销',
      onClick: async () => {
        for (const t of undoData) {
          const { id, created_at, updated_at, project_name, project_color, ...data } = t
          await useTaskStore.getState().createTask(data as any)
        }
      },
    })
    return { success: true, intent: 'delete_tasks', message: `已删除 ${targets.length} 个任务` }
  }

  const scopeDesc = all ? `全部 ${targets.length} 个` :
    completed ? `${targets.length} 个已完成` :
    dateBefore ? `${targets.length} 个过期` :
    projectName ? `项目「${projectName}」中 ${targets.length} 个` :
    `${targets.length} 个`

  return {
    success: true,
    intent: 'delete_tasks',
    message: `确认删除${scopeDesc}任务？此操作不可撤销。`,
    needsConfirm: true,
    confirmLabel: `确认删除 ${targets.length} 个`,
  }
}

// ── Handler: Complete Task ───────────────────────────────────────────

async function handleCompleteTask(params: Record<string, any>): Promise<CommandResult> {
  const store = useTaskStore.getState()
  const keyword = resolveContextRef(params.keyword || params.title || '')

  let targets: Task[]

  if (keyword) {
    targets = store.tasks.filter(t =>
      !t.is_completed && t.title.toLowerCase().includes(keyword.toLowerCase())
    )
  } else if (params.scope === 'all') {
    targets = store.tasks.filter(t => !t.is_completed)
  } else {
    targets = store.tasks.filter(t => !t.is_completed)
  }

  if (targets.length === 0) {
    return { success: false, intent: 'complete_task', message: keyword ? `没有找到包含「${keyword}」的未完成任务` : '没有待完成的任务' }
  }

  if (targets.length > 5 && !params.confirmed) {
    return {
      success: true,
      intent: 'complete_task',
      message: `确认完成全部 ${targets.length} 个任务？`,
      needsConfirm: true,
      confirmLabel: '确认完成全部',
    }
  }

  for (const t of targets) {
    await store.toggleComplete(t.id)
  }
  return { success: true, intent: 'complete_task', message: `已完成 ${targets.length} 个任务` }
}

// ── Handler: Update Task ─────────────────────────────────────────────

async function handleUpdateTask(params: Record<string, any>, _apiKey: string): Promise<CommandResult> {
  const store = useTaskStore.getState()
  const keyword = resolveContextRef(params.keyword || '')
  const newTitle = params.newTitle || params.title || ''
  const priority = [3, 2, 1].includes(params.priority) ? params.priority : undefined
  const dueDate = params.dueDate || undefined
  const dueTime = params.dueTime || undefined
  const projectName = params.projectName || undefined
  const stage = params.stage || undefined
  const note = params.note || undefined
  const recurrence = params.recurrence || undefined

  if (!keyword) {
    return { success: false, intent: 'update_task', message: '请指定要修改的任务，例如「把买菜改成明天」' }
  }

  const matches = store.tasks.filter(t => t.title.toLowerCase().includes(keyword.toLowerCase()))
  if (matches.length === 0) {
    return { success: false, intent: 'update_task', message: `没有找到包含「${keyword}」的任务` }
  }
  if (matches.length > 1 && !params.confirmed) {
    return {
      success: true,
      intent: 'update_task',
      message: `找到 ${matches.length} 个匹配「${keyword}」的任务，确认全部修改？`,
      needsConfirm: true,
      confirmLabel: '确认修改',
    }
  }

  const updates: Record<string, any> = {}
  if (newTitle) updates.title = newTitle
  if (priority !== undefined) updates.priority = priority
  if (dueDate) updates.due_date = dueDate
  if (dueTime !== undefined) updates.due_time = dueTime
  if (note !== undefined) updates.note = note
  if (stage !== undefined) updates.stage = stage
  if (recurrence) {
    updates.is_recurring = true
    updates.recurring_type = recurrence.type || null
    updates.recurring_interval = recurrence.interval || 1
    updates.recurring_days = recurrence.days || null
  }

  // Handle project change
  if (projectName) {
    const projects = useProjectStore.getState().projects
    const match = projects.find(p => p.name.toLowerCase() === projectName.toLowerCase())
    if (match) {
      updates.project_id = match.id
    }
  }

  if (Object.keys(updates).length === 0) {
    return { success: false, intent: 'update_task', message: '没有需要修改的内容' }
  }

  // Save undo data
  const undoData = matches.map(t => ({ id: t.id, title: t.title, priority: t.priority, due_date: t.due_date, project_id: t.project_id }))

  for (const t of matches) {
    await store.updateTask(t.id, updates)
  }

  if (matches.length <= 3) {
    useUIStore.getState().addToast(`已修改 ${matches.length} 个任务`, 'info', {
      label: '撤销',
      onClick: async () => {
        for (const u of undoData) {
          await store.updateTask(u.id, { title: u.title, priority: u.priority, due_date: u.due_date, project_id: u.project_id })
        }
      },
    })
  }

  return { success: true, intent: 'update_task', message: `已修改 ${matches.length} 个任务` }
}

// ── Handler: Create Project ──────────────────────────────────────────

async function handleCreateProject(params: Record<string, any>): Promise<CommandResult> {
  const name = params.name || ''
  if (!name.trim()) {
    return { success: false, intent: 'create_project', message: '请指定项目名称' }
  }

  const projects = useProjectStore.getState().projects
  if (projects.find(p => p.name === name.trim())) {
    return { success: false, intent: 'create_project', message: `项目「${name}」已存在` }
  }

  const color = params.color || '#00f0ff'
  await useProjectStore.getState().createProject(name.trim(), color)
  return { success: true, intent: 'create_project', message: `项目「${name}」已创建` }
}

// ── Handler: Manage Tags ─────────────────────────────────────────────

async function handleManageTags(params: Record<string, any>): Promise<CommandResult> {
  const action = params.action || 'create'
  const name = params.name || params.tagName || ''
  const color = params.color || '#ef4444'
  const taskKeyword = resolveContextRef(params.taskKeyword || '')
  const taskId = params.taskId || lastContext.lastTaskId

  const tagStore = useTagStore()
  const taskStore = useTaskStore()

  if (action === 'create') {
    if (!name.trim()) return { success: false, intent: 'manage_tags', message: '请指定标签名称' }
    const existing = tagStore.tags.find(t => t.name === name.trim())
    if (existing) return { success: true, intent: 'manage_tags', message: `标签「${name}」已存在` }

    await tagStore.createTag(name.trim(), color)
    return { success: true, intent: 'manage_tags', message: `标签「${name}」已创建` }
  }

  if (action === 'delete') {
    if (!name.trim()) return { success: false, intent: 'manage_tags', message: '请指定要删除的标签名称' }
    const tag = tagStore.tags.find(t => t.name.toLowerCase() === name.toLowerCase())

    if (!params.confirmed) {
      return {
        success: true,
        intent: 'manage_tags',
        message: `确认删除标签「${name}」？`,
        needsConfirm: true,
        confirmLabel: '确认删除',
      }
    }

    if (tag) {
      await tagStore.deleteTag(tag.id)
      return { success: true, intent: 'manage_tags', message: `标签「${name}」已删除` }
    }
    return { success: false, intent: 'manage_tags', message: `标签「${name}」不存在` }
  }

  if (action === 'assign') {
    if (!name.trim()) return { success: false, intent: 'manage_tags', message: '请指定标签名称' }
    let tag = tagStore.tags.find(t => t.name.toLowerCase() === name.toLowerCase())
    if (!tag) {
      await tagStore.createTag(name.trim(), color)
      // Re-fetch to get the new tag ID
      await tagStore.loadTags()
      tag = tagStore.tags.find(t => t.name === name.trim())
    }

    // Find task to assign
    let targetTask: Task | null = null
    if (taskId) {
      targetTask = taskStore.tasks.find(t => t.id === taskId) || null
    }
    if (!targetTask && taskKeyword) {
      targetTask = taskStore.tasks.find(t => t.title.toLowerCase().includes(taskKeyword.toLowerCase())) || null
    }

    if (targetTask && tag && window.api) {
      const existingTags = await window.api.tags.getForTask(targetTask.id)
      const existingIds = existingTags.map(t => t.id)
      if (!existingIds.includes(tag.id)) {
        await window.api.tags.setForTask(targetTask.id, [...existingIds, tag.id])
      }
      const taskName = targetTask.title.length > 15 ? targetTask.title.slice(0, 15) + '...' : targetTask.title
      return { success: true, intent: 'manage_tags', message: `已给「${taskName}」添加标签「${name}」` }
    }

    // Assign to all matching tasks
    if (taskKeyword && !targetTask) {
      const matches = taskStore.tasks.filter(t => t.title.toLowerCase().includes(taskKeyword.toLowerCase()))
      if (matches.length === 0) return { success: false, intent: 'manage_tags', message: '没有找到匹配的任务' }
      for (const m of matches) {
        if (tag && window.api) {
          const existingTags = await window.api.tags.getForTask(m.id)
          const existingIds = existingTags.map(t => t.id)
          if (!existingIds.includes(tag.id)) {
            await window.api.tags.setForTask(m.id, [...existingIds, tag.id])
          }
        }
      }
      return { success: true, intent: 'manage_tags', message: `已给 ${matches.length} 个任务添加标签「${name}」` }
    }

    return { success: false, intent: 'manage_tags', message: '请指定要分配标签的任务' }
  }

  return { success: false, intent: 'manage_tags', message: '未知的标签操作' }
}

// ── Helper: Assign Tags ──────────────────────────────────────────────

async function assignTagsToTask(taskId: string, tagNames: string[]): Promise<void> {
  const tagStore = useTagStore()
  const tagIds: string[] = []

  for (const name of tagNames) {
    let tag = tagStore.tags.find(t => t.name.toLowerCase() === name.toLowerCase())
    if (!tag) {
      await tagStore.createTag(name.trim(), '#ef4444')
      await tagStore.loadTags()
      tag = tagStore.tags.find(t => t.name === name.trim())
    }
    if (tag) tagIds.push(tag.id)
  }

  if (tagIds.length > 0) {
    try {
      if (window.api) {
        await window.api.tags.setForTask(taskId, tagIds)
      }
    } catch (err) {
      console.error('[AI Router] Tag assignment failed:', err)
    }
  }
}

// ── Handler: Board Control ───────────────────────────────────────────

async function handleBoardControl(params: Record<string, any>): Promise<CommandResult> {
  const action = params.action || 'create'
  const stageName = params.stageName || ''
  const newName = params.newName || ''
  const projectId = params.projectId || useProjectStore.getState().selectedProjectId

  if (!projectId) {
    return { success: false, intent: 'board_control', message: '请先选择一个项目' }
  }

  const boardStore = useBoardStore()

  if (action === 'create') {
    if (!stageName.trim()) return { success: false, intent: 'board_control', message: '请指定阶段名称' }
    await boardStore.createStage(projectId, stageName.trim())
    return { success: true, intent: 'board_control', message: `看板阶段「${stageName}」已创建` }
  }

  if (action === 'delete') {
    if (!stageName.trim()) return { success: false, intent: 'board_control', message: '请指定要删除的阶段名称' }
    const stage = boardStore.stages.find(s => s.name.toLowerCase() === stageName.toLowerCase())
    if (!stage) return { success: false, intent: 'board_control', message: `未找到阶段「${stageName}」` }

    if (!params.confirmed) {
      return {
        success: true,
        intent: 'board_control',
        message: `确认删除看板阶段「${stageName}」及其所有任务？`,
        needsConfirm: true,
        confirmLabel: '确认删除阶段',
      }
    }

    await boardStore.deleteStage(stage.id, projectId)
    return { success: true, intent: 'board_control', message: `看板阶段「${stageName}」已删除` }
  }

  if (action === 'rename') {
    if (!stageName.trim() || !newName.trim()) {
      return { success: false, intent: 'board_control', message: '请指定原名称和新名称' }
    }
    const stage = boardStore.stages.find(s => s.name.toLowerCase() === stageName.toLowerCase())
    if (!stage) return { success: false, intent: 'board_control', message: `未找到阶段「${stageName}」` }
    await boardStore.updateStage(stage.id, newName.trim())
    return { success: true, intent: 'board_control', message: `阶段已重命名为「${newName}」` }
  }

  return { success: false, intent: 'board_control', message: '未知的看板操作' }
}

// ── Handler: Pomodoro Control ────────────────────────────────────────

async function handlePomodoroControl(params: Record<string, any>): Promise<CommandResult> {
  const action = params.action || 'start'
  const duration = typeof params.duration === 'number' && params.duration > 0 ? params.duration : 25
  const taskKeyword = params.taskKeyword || ''
  const pomoStore = usePomodoroStore()
  const taskStore = useTaskStore()

  if (action === 'start') {
    // Find task if keyword provided
    if (taskKeyword) {
      const task = taskStore.tasks.find(t => t.title.toLowerCase().includes(taskKeyword.toLowerCase()))
      if (task) pomoStore.setTaskId(task.id)
    }

    // Start timer with duration
    pomoStore.startTimer()

    const taskInfo = taskKeyword ? `，专注「${taskKeyword}」` : ''
    return {
      success: true,
      intent: 'pomodoro_control',
      message: `番茄钟已开始 (${duration}分钟)${taskInfo}`,
      data: { duration },
    }
  }

  if (action === 'pause') {
    pomoStore.pauseTimer()
    return { success: true, intent: 'pomodoro_control', message: '番茄钟已暂停' }
  }

  if (action === 'stop' || action === 'reset') {
    pomoStore.resetTimer()
    return { success: true, intent: 'pomodoro_control', message: '番茄钟已停止' }
  }

  return { success: false, intent: 'pomodoro_control', message: '未知的番茄钟操作' }
}

// ── Handler: Create TimeLog ──────────────────────────────────────────

async function handleCreateTimelog(params: Record<string, any>): Promise<CommandResult> {
  const description = params.description || ''
  const taskKeyword = params.taskKeyword || ''
  const durationMinutes = params.duration_minutes || params.durationMinutes || null
  const startHour = params.start_hour || params.startHour || null
  const endHour = params.end_hour || params.endHour || null
  const logDate = params.log_date || params.logDate || new Date().toISOString().split('T')[0]

  if (!description && !durationMinutes) {
    return { success: false, intent: 'create_timelog', message: '请描述时间记录，例如「开发2小时」' }
  }

  let taskId: string | null = null
  if (taskKeyword) {
    const task = useTaskStore.getState().tasks.find(t => t.title.toLowerCase().includes(taskKeyword.toLowerCase()))
    if (task) taskId = task.id
  }

  if (!window.api) return { success: false, intent: 'create_timelog', message: '应用未就绪' }
  try {
    const log = await window.api.timelog.create({
      task_id: taskId,
      description: description || `工作时长`,
      start_hour: startHour,
      end_hour: endHour,
      duration_minutes: durationMinutes,
      log_date: logDate,
      source: 'ai',
    })
    return {
      success: true,
      intent: 'create_timelog',
      message: `时间记录已创建${taskKeyword ? `（关联「${taskKeyword}」）` : ''}`,
      data: log,
    }
  } catch {
    return { success: false, intent: 'create_timelog', message: '创建时间记录失败' }
  }
}

// ── Handler: Batch Update ────────────────────────────────────────────

async function handleBatchUpdate(input: string, apiKey: string): Promise<CommandResult> {
  try {
    const raw = await chat(apiKey, BATCH_UPDATE_PROMPT, input, {
      jsonMode: true,
      maxTokens: 800,
      temperature: 0.2,
    })
    const parsed = JSON.parse(raw)
    const { filters, updates } = parsed

    if (!filters || !updates) {
      return { success: false, intent: 'batch_update', message: '请指定筛选条件和修改内容' }
    }

    return executeBatchUpdate({ filters, updates, description: parsed.description })
  } catch {
    // Try NLP fallback from params
    return { success: false, intent: 'batch_update', message: '批量修改解析失败，请更明确地描述筛选条件和修改内容' }
  }
}

async function handleBatchUpdateConfirmed(params: Record<string, any>, _apiKey: string): Promise<CommandResult> {
  return executeBatchUpdate(params)
}

async function executeBatchUpdate(params: Record<string, any>): Promise<CommandResult> {
  const { filters = {}, updates = {} } = params
  const store = useTaskStore.getState()
  const allTasks = store.tasks

  // Apply filters
  let targets = allTasks
  if (filters.keyword) {
    targets = targets.filter(t => t.title.toLowerCase().includes(filters.keyword.toLowerCase()))
  }
  if (filters.projectName) {
    targets = targets.filter(t => (t.project_name || '').toLowerCase().includes(filters.projectName.toLowerCase()))
  }
  if ([3, 2, 1].includes(filters.priority)) {
    targets = targets.filter(t => t.priority === filters.priority)
  }
  if (filters.isCompleted === true) {
    targets = targets.filter(t => t.is_completed)
  } else if (filters.isCompleted === false) {
    targets = targets.filter(t => !t.is_completed)
  }
  if (filters.dateBefore) {
    targets = targets.filter(t => t.due_date && t.due_date < filters.dateBefore)
  }

  if (targets.length === 0) {
    return { success: true, intent: 'batch_update', message: '没有符合筛选条件的任务' }
  }

  // Build updates
  const taskUpdates: Record<string, any> = {}
  if (updates.newTitle) taskUpdates.title = updates.newTitle
  if ([3, 2, 1, 0].includes(updates.newPriority)) taskUpdates.priority = updates.newPriority
  if (updates.newDueDate) taskUpdates.due_date = updates.newDueDate
  if (updates.newDueTime !== undefined) taskUpdates.due_time = updates.newDueTime
  if (updates.newStage) taskUpdates.stage = updates.newStage

  // Resolve project
  if (updates.newProjectName) {
    const projects = useProjectStore.getState().projects
    const match = projects.find(p => p.name.toLowerCase() === updates.newProjectName.toLowerCase())
    if (match) taskUpdates.project_id = match.id
  }

  if (Object.keys(taskUpdates).length === 0) {
    return { success: false, intent: 'batch_update', message: '没有需要修改的内容' }
  }

  if (targets.length > 3 && !params.confirmed) {
    return {
      success: true,
      intent: 'batch_update',
      message: `将修改 ${targets.length} 个任务 (${params.description || ''})，确认？`,
      needsConfirm: true,
      confirmLabel: `确认修改 ${targets.length} 个`,
    }
  }

  // Save undo data
  const undoData = targets.map(t => ({ id: t.id, title: t.title, priority: t.priority, due_date: t.due_date, project_id: t.project_id }))

  // Batch update in chunks of 50
  const chunkSize = 50
  for (let i = 0; i < targets.length; i += chunkSize) {
    const chunk = targets.slice(i, i + chunkSize)
    await store.batchUpdate(chunk.map(t => t.id), taskUpdates)
  }

  useUIStore.getState().addToast(`已修改 ${targets.length} 个任务`, 'info', {
    label: '撤销',
    onClick: async () => {
      for (const u of undoData) {
        await store.updateTask(u.id, { title: u.title, priority: u.priority, due_date: u.due_date, project_id: u.project_id })
      }
    },
  })

  return {
    success: true,
    intent: 'batch_update',
    message: `已修改 ${targets.length} 个任务 (${params.description || ''})`,
  }
}

// ── Handler: Manage SmartList ────────────────────────────────────────

async function handleManageSmartlist(params: Record<string, any>): Promise<CommandResult> {
  const action = params.action || 'create'
  const name = params.name || ''

  if (!name.trim()) return { success: false, intent: 'manage_smartlist', message: '请指定智能列表名称' }

  if (action === 'create') {
    const filtersDesc = params.filtersDescription || params.filters || ''
    // Build filters JSON from description
    let filtersJson = '{}'
    try {
      if (typeof filtersDesc === 'string' && filtersDesc.trim()) {
        // Build filters from description keywords
        const filters: Record<string, any> = {}
        if (filtersDesc.includes('高优') || filtersDesc.includes('P3')) filters.priority = 3
        if (filtersDesc.includes('中优') || filtersDesc.includes('P2')) filters.priority = 2
        if (filtersDesc.includes('未完成')) filters.is_completed = false
        if (filtersDesc.includes('已完成')) filters.is_completed = true
        filtersJson = JSON.stringify(filters)
      }
    } catch { /* keep default */ }

    if (!window.api) return { success: false, intent: 'manage_smartlist', message: '应用未就绪' }
    try {
      await window.api.smartlists.create(name.trim(), filtersJson, params.icon || 'List')
      return { success: true, intent: 'manage_smartlist', message: `智能列表「${name}」已创建` }
    } catch {
      return { success: false, intent: 'manage_smartlist', message: '创建智能列表失败' }
    }
  }

  if (action === 'delete') {
    if (!params.confirmed) {
      return {
        success: true,
        intent: 'manage_smartlist',
        message: `确认删除智能列表「${name}」？`,
        needsConfirm: true,
        confirmLabel: '确认删除',
      }
    }

    if (!window.api) return { success: false, intent: 'manage_smartlist', message: '应用未就绪' }
    try {
      const lists = await window.api.smartlists.getAll()
      const match = lists.find(l => l.name.toLowerCase() === name.toLowerCase())
      if (match) {
        await window.api.smartlists.delete(match.id)
        return { success: true, intent: 'manage_smartlist', message: `智能列表「${name}」已删除` }
      }
      return { success: false, intent: 'manage_smartlist', message: `智能列表「${name}」不存在` }
    } catch {
      return { success: false, intent: 'manage_smartlist', message: '删除智能列表失败' }
    }
  }

  return { success: false, intent: 'manage_smartlist', message: '未知的智能列表操作' }
}

// ── Handler: Filter Tasks ────────────────────────────────────────────

async function handleFilterTasks(params: Record<string, any>): Promise<CommandResult> {
  const filters: Record<string, any> = {}
  if ([3, 2, 1].includes(params.priority)) filters.priority = params.priority
  if (params.projectName) {
    const projects = useProjectStore.getState().projects
    const match = projects.find(p => p.name.toLowerCase() === params.projectName.toLowerCase())
    if (match) filters.project_id = match.id
  }
  if (params.tagName) filters.tag_id = params.tagName
  if (params.hasDate !== undefined) filters.has_date = params.hasDate
  if (params.keyword) filters.keyword = params.keyword

  if (Object.keys(filters).length === 0) {
    return { success: false, intent: 'filter_tasks', message: '请指定筛选条件' }
  }

  const store = useTaskStore.getState()

  if (filters.keyword) {
    await store.searchTasks(filters.keyword)
  } else {
    await store.filterTasks(filters)
  }

  const descParts: string[] = []
  if (filters.priority) descParts.push(`P${filters.priority}`)
  if (filters.project_id) descParts.push(params.projectName || '指定项目')
  if (filters.keyword) descParts.push(`「${filters.keyword}」`)

  return {
    success: true,
    intent: 'filter_tasks',
    message: `已筛选${descParts.join(' ')}，找到 ${store.tasks.length} 个结果`,
  }
}

// ── Handler: Compound ────────────────────────────────────────────────

async function handleCompound(input: string, apiKey: string): Promise<CommandResult> {
  try {
    const raw = await chat(apiKey, COMPOUND_PARSE_PROMPT, input, {
      jsonMode: true,
      maxTokens: 1500,
      temperature: 0.2,
    })
    const parsed = JSON.parse(raw)
    const steps: Array<{ intent: string; params: Record<string, any>; description: string; refStep?: number }> = parsed.steps || []

    if (steps.length === 0) {
      return { success: false, intent: 'compound', message: '无法解析复合指令，请分步描述' }
    }

    // Check if any step is destructive
    const hasDestructive = steps.some(s =>
      ['delete_tasks', 'batch_update'].includes(s.intent) ||
      (s.intent === 'manage_tags' && s.params?.action === 'delete') ||
      (s.intent === 'board_control' && s.params?.action === 'delete') ||
      (s.intent === 'manage_smartlist' && s.params?.action === 'delete')
    )

    if (hasDestructive && !(parsed as any).confirmed) {
      return {
        success: true,
        intent: 'compound',
        message: `${parsed.description || `将执行 ${steps.length} 个步骤`}，其中包含不可逆操作，确认执行？`,
        needsConfirm: true,
        confirmLabel: '确认执行全部',
        data: { steps, description: parsed.description },
      }
    }

    return executeCompoundSteps(steps, parsed.description)
  } catch {
    return { success: false, intent: 'compound', message: '复合指令解析失败' }
  }
}

async function handleCompoundConfirmed(prevResult: CommandResult, _apiKey: string): Promise<CommandResult> {
  const steps = prevResult.data?.steps || prevResult._params?.steps || []
  const description = prevResult.data?.description || prevResult._params?.description || ''
  return executeCompoundSteps(steps, description)
}

async function executeCompoundSteps(
  steps: Array<{ intent: string; params: Record<string, any>; description: string; refStep?: number }>,
  overallDescription: string
): Promise<CommandResult> {
  const results: string[] = []
  const stepOutputs: Record<number, any> = {}

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]

    // Resolve refStep references
    if (step.refStep !== undefined && stepOutputs[step.refStep]) {
      const ref = stepOutputs[step.refStep]
      if (ref?.id) step.params.projectId = step.params.projectId || ref.id
      if (ref?.title) step.params.taskKeyword = step.params.taskKeyword || ref.title
    }

    try {
      let result: CommandResult
      switch (step.intent) {
        case 'create_task': {
          const parsed = await aiParseTask(step.params.title || step.description, '', false)
          if (parsed) {
            const task = await useTaskStore.getState().createTask({
              title: parsed.title || step.params.title,
              priority: parsed.priority || step.params.priority || 0,
              due_date: parsed.dueDate || step.params.dueDate || null,
              project_id: step.params.projectId || null,
              note: parsed.note || step.params.note || '',
            })
            stepOutputs[i] = task
            result = { success: true, intent: 'create_task', message: `已创建「${parsed.title || step.params.title}」` }
          } else {
            result = { success: false, intent: 'create_task', message: '创建失败' }
          }
          break
        }
        case 'create_project': {
          await useProjectStore.getState().createProject(step.params.name || '新项目', step.params.color || '#00f0ff')
          const projects = useProjectStore.getState().projects
          const proj = projects.find(p => p.name === (step.params.name || '新项目'))
          stepOutputs[i] = proj
          result = { success: true, intent: 'create_project', message: `已创建项目「${step.params.name}」` }
          break
        }
        case 'delete_tasks': {
          result = await handleDeleteTasks({ ...step.params, confirmed: true })
          break
        }
        case 'complete_task': {
          result = await handleCompleteTask({ ...step.params, confirmed: true })
          break
        }
        case 'batch_update': {
          result = await executeBatchUpdate({ ...step.params, confirmed: true })
          break
        }
        case 'pomodoro_control': {
          result = await handlePomodoroControl(step.params)
          break
        }
        case 'manage_tags': {
          result = await handleManageTags({ ...step.params, confirmed: true })
          break
        }
        case 'create_timelog': {
          result = await handleCreateTimelog(step.params)
          break
        }
        case 'navigate': {
          result = await handleNavigate(step.params.target || '')
          break
        }
        case 'search': {
          result = await handleSearch(step.params.query || '')
          break
        }
        case 'generate_report': {
          result = await handleGenerateReport(step.params, '')
          break
        }
        case 'plan_day': {
          result = await handlePlanDay('')
          break
        }
        default: {
          result = { success: false, intent: 'query', message: `未知步骤类型: ${step.intent}` }
        }
      }

      if (result.success) {
        results.push(`✓ ${step.description || result.message}`)
      } else {
        results.push(`✗ ${step.description}: ${result.message}`)
        if (!step.params.stopOnError) break
      }
    } catch (err) {
      results.push(`✗ ${step.description}: ${err instanceof Error ? err.message : '执行失败'}`)
      break
    }
  }

  const successCount = results.filter(r => r.startsWith('✓')).length
  return {
    success: successCount === steps.length,
    intent: 'compound',
    message: `${overallDescription || '复合指令'}完成 (${successCount}/${steps.length}):\n${results.join('\n')}`,
    data: { results, stepOutputs },
  }
}

// ── Handler: Smart Query ─────────────────────────────────────────────

async function handleSmartQuery(
  intentResult: IntentResult,
  input: string,
  apiKey: string
): Promise<CommandResult> {
  const question = intentResult.params.question || input

  // Build context for the AI with current tasks
  const tasks = useTaskStore.getState().tasks
  const projects = useProjectStore.getState().projects
  const todayMinutes = usePomodoroStore.getState().todayMinutes

  const taskSummary = tasks.slice(0, 30).map(t =>
    `[${t.is_completed ? '✓' : '○'}] ${t.title} (P${t.priority})${t.due_date ? ' 📅' + t.due_date : ''}${t.project_name ? ' #' + t.project_name : ''}`
  ).join('\n')

  const projectSummary = projects.map(p => `#${p.name} (${p.color})`).join(' ')

  try {
    const today = new Date().toISOString().split('T')[0]
    const raw = await chat(apiKey,
      `你是 NEON 任务助手。根据用户的问题和当前任务列表，给出有用回答。今天是 ${today}。
可以建议操作但不执行。用中文简短回答，100字以内。
当前统计：${tasks.length}个任务，${projects.length}个项目，今日专注${todayMinutes}分钟。`,
      `当前任务：\n${taskSummary || '(空)'}\n项目：${projectSummary || '(无)'}\n\n用户问题：${question}`
    )
    return {
      success: true,
      intent: 'query',
      message: raw.trim() || '无法理解该问题',
      data: { question },
    }
  } catch {
    return {
      success: true,
      intent: 'query',
      message: intentResult.response || `收到：「${input.slice(0, 30)}」`,
      data: { question },
    }
  }
}
