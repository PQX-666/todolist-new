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

  startTimer: () => void
  pauseTimer: () => void
  resetTimer: () => void
  tick: () => void
  setTaskId: (id: string | null) => void
  loadTodayMinutes: () => Promise<void>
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

  startTimer: () => {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    const id = setInterval(() => get().tick(), 1000)
    set({ timerState: 'running', intervalId: id })
  },

  pauseTimer: () => {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    set({ timerState: 'paused', intervalId: null })
  },

  resetTimer: () => {
    const { intervalId, isBreak } = get()
    if (intervalId) clearInterval(intervalId)
    set({
      timerState: 'idle',
      minutes: isBreak ? 5 : 25,
      seconds: 0,
      totalMinutes: isBreak ? 5 : 25,
      intervalId: null,
    })
  },

  tick: () => {
    const { minutes, seconds, isBreak, sessions, taskId } = get()
    if (seconds > 0) {
      set({ seconds: seconds - 1 })
    } else if (minutes > 0) {
      set({ minutes: minutes - 1, seconds: 59 })
    } else {
      // Timer finished
      const { intervalId } = get()
      if (intervalId) clearInterval(intervalId)

      if (!isBreak) {
        // Work session ended, start break
        const newSessions = sessions + 1
        // Save to DB
        window.api.pomodoro.addSession(taskId, get().totalMinutes).catch(() => {})
        window.api.pomodoro.getTodayMinutes().then(total => set({ todayMinutes: total })).catch(() => {})
        // Show notification
        new Notification('🍅 番茄钟完成！', { body: '休息 5 分钟吧', icon: '' })

        set({
          timerState: 'break',
          minutes: 5, seconds: 0,
          totalMinutes: 5,
          isBreak: true,
          sessions: newSessions,
          intervalId: null,
        })
      } else {
        // Break ended
        new Notification('☕ 休息结束', { body: '准备开始下一个番茄钟', icon: '' })
        set({
          timerState: 'idle',
          minutes: 25, seconds: 0,
          totalMinutes: 25,
          isBreak: false,
          intervalId: null,
        })
      }
    }
  },

  setTaskId: (id) => set({ taskId: id }),

  loadTodayMinutes: async () => {
    const total = await window.api.pomodoro.getTodayMinutes()
    set({ todayMinutes: total })
  },
}))
