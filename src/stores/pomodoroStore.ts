import { create } from 'zustand'

type TimerState = 'idle' | 'running' | 'paused' | 'break'

interface PomodoroState {
  timerState: TimerState
  minutes: number
  seconds: number
  totalMinutes: number
  isBreak: boolean
  sessions: number
  todayMinutes: number
  taskId: string | null
  intervalId: ReturnType<typeof setInterval> | null
  startedAt: number | null
  remainingMs: number

  startTimer: () => void
  pauseTimer: () => void
  resetTimer: () => void
  tick: () => void
  setTaskId: (id: string | null) => void
  loadTodayMinutes: () => Promise<void>
}

function playBeep(frequency: number, duration: number, type: OscillatorType = 'sine'): void {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(frequency, ctx.currentTime)
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + duration)
  } catch {
    // Audio not available
  }
}

function playWorkEndSound(): void {
  playBeep(880, 0.15)
  setTimeout(() => playBeep(1100, 0.15), 150)
  setTimeout(() => playBeep(1320, 0.3), 300)
}

function playBreakEndSound(): void {
  playBeep(660, 0.2)
  setTimeout(() => playBeep(440, 0.3), 200)
}

function notify(title: string, body: string): void {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '' })
    }
  } catch {
    // Notifications not available
  }
}

export const usePomodoroStore = create<PomodoroState>((set, get) => ({
  timerState: 'idle',
  minutes: 25,
  seconds: 0,
  totalMinutes: 25,
  isBreak: false,
  sessions: 0,
  todayMinutes: 0,
  taskId: null,
  intervalId: null,
  startedAt: null,
  remainingMs: 25 * 60 * 1000,

  startTimer: () => {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    const totalMs = get().remainingMs > 0 ? get().remainingMs : get().totalMinutes * 60 * 1000
    const id = setInterval(() => get().tick(), 200)
    set({ timerState: 'running', intervalId: id, startedAt: Date.now(), remainingMs: totalMs })
  },

  pauseTimer: () => {
    const { intervalId, startedAt, remainingMs } = get()
    if (intervalId) clearInterval(intervalId)
    const elapsed = startedAt ? Date.now() - startedAt : 0
    const newRemaining = Math.max(0, remainingMs - elapsed)
    set({
      timerState: 'paused',
      intervalId: null,
      startedAt: null,
      remainingMs: newRemaining,
      minutes: Math.floor(newRemaining / 60000),
      seconds: Math.floor((newRemaining % 60000) / 1000),
    })
  },

  resetTimer: () => {
    const { intervalId, isBreak } = get()
    if (intervalId) clearInterval(intervalId)
    const minutes = isBreak ? 5 : 25
    set({
      timerState: 'idle',
      minutes,
      seconds: 0,
      totalMinutes: minutes,
      intervalId: null,
      startedAt: null,
      remainingMs: minutes * 60 * 1000,
    })
  },

  tick: () => {
    const { startedAt, remainingMs, isBreak, sessions, taskId, totalMinutes } = get()
    if (!startedAt) return

    const elapsed = Date.now() - startedAt
    const msLeft = Math.max(0, remainingMs - elapsed)
    const mins = Math.floor(msLeft / 60000)
    const secs = Math.floor((msLeft % 60000) / 1000)

    set({ minutes: mins, seconds: secs })

    if (msLeft <= 0) {
      // Timer finished
      const { intervalId } = get()
      if (intervalId) clearInterval(intervalId)

      if (!isBreak) {
        // Work session ended, start break
        const newSessions = sessions + 1
        const isLongBreak = newSessions % 4 === 0
        const breakMinutes = isLongBreak ? 15 : 5

        if (window.api) {
          window.api.pomodoro.addSession(taskId, totalMinutes).catch((err: unknown) => {
            console.error('[Pomodoro] Failed to save session:', err)
          })
          window.api.pomodoro.getTodayMinutes().then(t => set({ todayMinutes: t })).catch((err: unknown) => {
            console.error('[Pomodoro] Failed to load today minutes:', err)
          })
        }

        playWorkEndSound()
        notify('🍅 番茄钟完成', `已完成 ${newSessions} 个番茄，休息一下吧！`)

        set({
          timerState: 'break',
          minutes: breakMinutes, seconds: 0,
          totalMinutes: breakMinutes,
          isBreak: true,
          sessions: newSessions,
          intervalId: null,
          startedAt: null,
          remainingMs: breakMinutes * 60 * 1000,
        })
      } else {
        // Break ended
        playBreakEndSound()
        notify('☕ 休息结束', '准备开始下一个番茄钟')

        set({
          timerState: 'idle',
          minutes: 25, seconds: 0,
          totalMinutes: 25,
          isBreak: false,
          intervalId: null,
          startedAt: null,
          remainingMs: 25 * 60 * 1000,
        })
      }
    }
  },

  setTaskId: (id) => set({ taskId: id }),

  loadTodayMinutes: async () => {
    if (!window.api) return
    try {
      const total = await window.api.pomodoro.getTodayMinutes()
      set({ todayMinutes: total })
    } catch (err) {
      console.error('[Pomodoro] loadTodayMinutes:', err)
    }
  },
}))
