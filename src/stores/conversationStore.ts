import { create } from 'zustand'

export interface ConversationMessage {
  role: 'user' | 'assistant'
  content: string
  intent?: string
  data?: any
  timestamp: number
}

interface ConversationContext {
  lastTaskId?: string
  lastTaskTitle?: string
  lastProjectId?: string
  lastProjectName?: string
  lastView?: string
}

interface ConversationState {
  messages: ConversationMessage[]
  context: ConversationContext
  isActive: boolean

  addMessage: (role: 'user' | 'assistant', content: string, intent?: string, data?: any) => void
  updateContext: (ctx: Partial<ConversationContext>) => void
  getRecentSummary: (count?: number) => string
  resolveReference: (keyword: string) => string
  clearHistory: () => void
  getLastEntity: (type: 'task' | 'project') => { id?: string; title?: string }
}

const MAX_MESSAGES = 20

export const useConversationStore = create<ConversationState>((set, get) => ({
  messages: [],
  context: {},
  isActive: false,

  addMessage: (role, content, intent, data) => {
    set(state => {
      const next = [...state.messages, { role, content, intent, data, timestamp: Date.now() }]
      if (next.length > MAX_MESSAGES) next.splice(0, 2)
      return {
        messages: next,
        isActive: true,
        context: {
          ...state.context,
          ...(data?.id && intent === 'create_task' ? { lastTaskId: data.id, lastTaskTitle: data.title } : {}),
          ...(data?.id && intent === 'update_task' ? { lastTaskId: data.id, lastTaskTitle: data.title } : {}),
          ...(data?.id && intent === 'create_project' ? { lastProjectId: data.id, lastProjectName: data.name } : {}),
        },
      }
    })
  },

  updateContext: (ctx) => {
    set(state => ({ context: { ...state.context, ...ctx } }))
  },

  getRecentSummary: (count = 3) => {
    const recent = get().messages.filter(m => m.role === 'user').slice(-count)
    if (recent.length === 0) return ''
    return '最近操作：\n' + recent.map(m => `- 用户说"${m.content}"`).join('\n')
  },

  resolveReference: (keyword) => {
    const ctx = get().context
    const refs = ['它', '这个', '那个', '这', '刚才', '刚才那个']
    if (!keyword || keyword.length <= 1 || refs.includes(keyword)) {
      return ctx.lastTaskTitle || ctx.lastTaskId || ctx.lastProjectName || keyword
    }
    return keyword
  },

  clearHistory: () => {
    set({ messages: [], context: {}, isActive: false })
  },

  getLastEntity: (type) => {
    const ctx = get().context
    if (type === 'task') return { id: ctx.lastTaskId, title: ctx.lastTaskTitle }
    if (type === 'project') return { id: ctx.lastProjectId, title: ctx.lastProjectName }
    return {}
  },
}))
