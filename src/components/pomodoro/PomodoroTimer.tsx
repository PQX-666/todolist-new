import { useEffect } from 'react'
import { usePomodoroStore } from '@/stores/pomodoroStore'
import { useUIStore } from '@/stores/uiStore'
import { Play, Pause, RotateCcw, X } from 'lucide-react'

const CIRCLE_RADIUS = 90
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

export function PomodoroTimer() {
  const {
    timerState, minutes, seconds, totalMinutes, isBreak, sessions, todayMinutes,
    startTimer, pauseTimer, resetTimer, loadTodayMinutes,
  } = usePomodoroStore()
  const setPomodoroOpen = useUIStore((s) => s.setPomodoroOpen)

  useEffect(() => {
    loadTodayMinutes()
  }, [])

  const totalSeconds = totalMinutes * 60
  const remainingSeconds = minutes * 60 + seconds
  const progress = 1 - remainingSeconds / totalSeconds
  const strokeDashoffset = CIRCLE_CIRCUMFERENCE * (1 - progress)

  const displayTime =
    timerState === 'idle'
      ? `${totalMinutes}:00`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return (
    <div className="flex flex-col items-center py-6 px-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between w-full mb-4">
        <span className="text-xs font-medium text-[var(--text-secondary)] tracking-wide">
          {isBreak ? '☕ 休息时间' : '🍅 番茄钟'}
        </span>
        <button
          onClick={() => usePomodoroStore.getState().resetTimer()}
          className="p-1 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)]"
        >
          <X size={14} />
        </button>
      </div>

      {/* Timer circle */}
      <div className="relative mb-6">
        <svg width="220" height="220" className="-rotate-90">
          <circle
            cx="110" cy="110" r={CIRCLE_RADIUS}
            fill="none" stroke="var(--border)" strokeWidth="6"
          />
          <circle
            cx="110" cy="110" r={CIRCLE_RADIUS}
            fill="none"
            stroke={isBreak ? '#22c55e' : 'var(--accent)'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-linear"
            style={{
              filter: `drop-shadow(0 0 6px ${isBreak ? 'rgba(34,197,94,0.3)' : 'rgba(99,102,241,0.3)'})`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-5xl font-bold tabular-nums tracking-tight"
            style={{ color: isBreak ? '#22c55e' : 'var(--text-primary)' }}
          >
            {displayTime}
          </span>
          <span className="text-xs text-[var(--text-tertiary)] mt-1">
            {timerState === 'idle' ? '准备开始' : timerState === 'running' ? '进行中...' : '已暂停'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-6">
        {timerState === 'running' ? (
          <button
            onClick={pauseTimer}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-medium text-sm hover:brightness-95 transition-all shadow-sm"
          >
            <Pause size={16} /> 暂停
          </button>
        ) : (
          <button
            onClick={startTimer}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm text-white transition-all shadow-sm hover:opacity-90 ${
              isBreak ? 'bg-green-500 hover:bg-green-600' : 'bg-[var(--accent)]'
            }`}
          >
            <Play size={16} /> {timerState === 'paused' ? '继续' : '开始专注'}
          </button>
        )}
        {timerState !== 'idle' && (
          <button
            onClick={resetTimer}
            className="p-2.5 rounded-xl hover:bg-[var(--hover)] text-[var(--text-tertiary)] transition-colors"
            title="重置"
          >
            <RotateCcw size={16} />
          </button>
        )}
      </div>

      {/* Session presets */}
      {timerState === 'idle' && (
        <div className="flex gap-1.5 mb-4">
          {[15, 25, 45].map((mins) => {
            const store = usePomodoroStore.getState()
            return (
              <button
                key={mins}
                onClick={() => {
                  store.resetTimer()
                  usePomodoroStore.setState({ minutes: mins, seconds: 0, totalMinutes: mins, isBreak: false })
                }}
                className={`text-xs px-3 py-1 rounded-full transition-all ${
                  totalMinutes === mins && !isBreak
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--hover)]'
                }`}
              >
                {mins} 分钟
              </button>
            )
          })}
        </div>
      )}

      {/* Stats */}
      <div className="w-full border-t border-[var(--border)] pt-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-tertiary)]">本次完成</span>
          <span className="text-[var(--text-primary)] font-semibold tabular-nums">{sessions} 个番茄</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-tertiary)]">今日专注</span>
          <span className="text-[var(--text-primary)] font-semibold tabular-nums">{todayMinutes} 分钟</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-tertiary)]">状态</span>
          <span className={isBreak ? 'text-green-500' : 'text-[var(--accent)]'}>
            {isBreak ? '休息中' : timerState === 'idle' ? '就绪' : '专注中'}
          </span>
        </div>
      </div>
    </div>
  )
}
