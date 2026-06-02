import { create } from 'zustand'

const RATE_LIMIT_PER_HOUR = 60
const COOLDOWN_AFTER_FAILURES = 5 * 60 * 1000 // 5 minutes
const MAX_CONSECUTIVE_FAILURES = 3

interface AIState {
  apiKey: string
  baseURL: string
  enabled: boolean
  callCount: number
  rateLimited: boolean
  cooldownUntil: number | null
  consecutiveFailures: number

  setApiKey: (key: string) => void
  setBaseURL: (url: string) => void
  setEnabled: (enabled: boolean) => void
  incrementCalls: () => boolean
  recordFailure: () => void
  recordSuccess: () => void
  resetCallCount: () => void
}

function getHourlyCallCount(): { count: number; hour: number } {
  const stored = localStorage.getItem('ai_hourly')
  if (!stored) return { count: 0, hour: new Date().getHours() }
  try {
    const parsed = JSON.parse(stored)
    return { count: parsed.count || 0, hour: parsed.hour || 0 }
  } catch {
    return { count: 0, hour: 0 }
  }
}

function saveHourlyCallCount(count: number): void {
  localStorage.setItem('ai_hourly', JSON.stringify({
    count,
    hour: new Date().getHours(),
  }))
}

export const useAIStore = create<AIState>((set, get) => ({
  apiKey: localStorage.getItem('ai_apiKey') || '',
  baseURL: localStorage.getItem('ai_baseURL') || 'https://api.deepseek.com',
  enabled: localStorage.getItem('ai_enabled') === 'true',
  callCount: parseInt(localStorage.getItem('ai_callCount') || '0', 10),
  rateLimited: localStorage.getItem('ai_rateLimited') === 'true',
  cooldownUntil: (() => {
    const cd = localStorage.getItem('ai_cooldownUntil')
    return cd ? parseInt(cd, 10) : null
  })(),
  consecutiveFailures: parseInt(localStorage.getItem('ai_consecutiveFailures') || '0', 10),

  setApiKey: (key) => {
    localStorage.setItem('ai_apiKey', key)
    set({ apiKey: key })
  },
  setBaseURL: (url) => {
    localStorage.setItem('ai_baseURL', url)
    set({ baseURL: url })
  },
  setEnabled: (enabled) => {
    localStorage.setItem('ai_enabled', String(enabled))
    set({ enabled })
  },

  incrementCalls: () => {
    const state = get()

    // Check cooldown
    if (state.cooldownUntil && Date.now() < state.cooldownUntil) {
      return false // Still in cooldown
    }

    // Reset cooldown if expired
    if (state.cooldownUntil && Date.now() >= state.cooldownUntil) {
      set({ rateLimited: false, cooldownUntil: null })
      localStorage.setItem('ai_rateLimited', 'false')
      localStorage.removeItem('ai_cooldownUntil')
    }

    // Check hourly rate limit
    const hourly = getHourlyCallCount()
    const currentHour = new Date().getHours()
    if (hourly.hour !== currentHour) {
      saveHourlyCallCount(1)
    } else if (hourly.count >= RATE_LIMIT_PER_HOUR) {
      set({ rateLimited: true })
      localStorage.setItem('ai_rateLimited', 'true')
      return false
    } else {
      saveHourlyCallCount(hourly.count + 1)
    }

    const next = state.callCount + 1
    localStorage.setItem('ai_callCount', String(next))
    set({ callCount: next })
    return true
  },

  recordFailure: () => {
    const failures = get().consecutiveFailures + 1
    localStorage.setItem('ai_consecutiveFailures', String(failures))
    set({ consecutiveFailures: failures })

    if (failures >= MAX_CONSECUTIVE_FAILURES) {
      const cooldownUntil = Date.now() + COOLDOWN_AFTER_FAILURES
      localStorage.setItem('ai_rateLimited', 'true')
      localStorage.setItem('ai_cooldownUntil', String(cooldownUntil))
      set({ rateLimited: true, cooldownUntil })
    }
  },

  recordSuccess: () => {
    localStorage.setItem('ai_consecutiveFailures', '0')
    set({ consecutiveFailures: 0 })
  },

  resetCallCount: () => {
    localStorage.setItem('ai_callCount', '0')
    saveHourlyCallCount(0)
    set({ callCount: 0 })
  },
}))
