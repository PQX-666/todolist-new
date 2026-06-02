import { useEffect, useState } from 'react'
import { usePomodoroStore } from '@/stores/pomodoroStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { Play, Pause, RotateCcw, Link2 } from 'lucide-react'

const CIRCLE_RADIUS = 105
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

export function PomodoroTimer() {
  const {
    timerState, minutes, seconds, totalMinutes, isBreak, sessions, todayMinutes,
    startTimer, pauseTimer, resetTimer, loadTodayMinutes, taskId, setTaskId,
  } = usePomodoroStore()
  const tasks = useTaskStore((s) => s.tasks)
  const [showTaskSelect, setShowTaskSelect] = useState(false)
  const addToast = useUIStore((s) => s.addToast)

  useEffect(() => { loadTodayMinutes() }, [])

  // Log completed sessions to daily record (no duplicate notification — store handles that)
  useEffect(() => {
    if (sessions > 0 && taskId) {
      const linkedTask = tasks.find(t => t.id === taskId)
      const today = new Date().toISOString().split('T')[0]
      window.api.timelog.create({
        description: linkedTask ? `专注：${linkedTask.title}` : `番茄钟 #${sessions}`,
        task_id: taskId,
        duration_minutes: totalMinutes,
        source: 'pomodoro',
        log_date: today,
        start_hour: new Date().getHours(),
        end_hour: Math.min(new Date().getHours() + 1, 23),
      }).then(() => {
        addToast(`✅ 番茄钟已记录到日报`, 'success')
      }).catch((err: unknown) => {
        console.error('[PomodoroTimer] Failed to record timelog:', err)
      })
    }
  }, [sessions])

  const totalSeconds = totalMinutes * 60
  const remainingSeconds = minutes * 60 + seconds
  const progress = 1 - remainingSeconds / totalSeconds
  const strokeDashoffset = CIRCLE_CIRCUMFERENCE * (1 - progress)

  const displayTime =
    timerState === 'idle'
      ? `${totalMinutes}:00`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  const linkedTask = tasks.find(t => t.id === taskId)

  return (
    <div className="flex flex-col items-center py-8 px-6 animate-fade-in">
      <div className="flex items-center justify-between w-full mb-6">
        <span className={`text-xs font-semibold tracking-widest uppercase ${isBreak ? 'text-green-500' : 'text-[var(--accent)]'}`}>
          {isBreak ? '☕ 休息' : '🍅 专注'}
        </span>
      </div>

      {/* Timer circle */}
      <div className="relative mb-8">
        <svg width="250" height="250" className="-rotate-90 drop-shadow-lg">
          <defs>
            <radialGradient id="bgGrad" cx="50%" cy="50%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.05" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="125" cy="125" r={CIRCLE_RADIUS + 8} fill="url(#bgGrad)" />
          <circle cx="125" cy="125" r={CIRCLE_RADIUS} fill="none" stroke="var(--border)" strokeWidth="7" />
          <circle
            cx="125" cy="125" r={CIRCLE_RADIUS}
            fill="none"
            stroke={isBreak ? '#00ff41' : 'url(#timerGrad)'}
            strokeWidth="7" strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-linear"
            style={{ filter: `drop-shadow(0 0 12px ${isBreak ? 'rgba(0,255,65,0.5)' : 'rgba(0,240,255,0.5)'})` }}
          />
          <defs>
            <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00f0ff" />
              <stop offset="100%" stopColor="#ff00ff" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-bold tabular-nums tracking-tight font-mono cyber-text-glow" style={{ color: isBreak ? '#00ff41' : 'var(--accent-cyan)' }}>
            {displayTime}
          </span>
          <span className="text-sm text-[var(--text-tertiary)] mt-2">
            {timerState === 'idle' ? '准备开始' : timerState === 'running' ? '进行中...' : '已暂停'}
          </span>
          {linkedTask && (
            <span className="text-xs text-[var(--accent)] mt-2 bg-[var(--accent-light)] px-2.5 py-1 rounded-full">
              {linkedTask.title.slice(0, 15)}{linkedTask.title.length > 15 ? '...' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-6">
        {timerState === 'running' ? (
          <button
            onClick={pauseTimer}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-900/20 text-amber-400 font-semibold text-sm hover:brightness-95 transition-all shadow-sm"
          >
            <Pause size={18} /> 暂停
          </button>
        ) : (
          <button
            onClick={startTimer}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all shadow-md hover:shadow-lg hover:opacity-95"
            style={{ background: isBreak ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'var(--accent-gradient)' }}
          >
            <Play size={18} /> {timerState === 'paused' ? '继续' : '开始专注'}
          </button>
        )}
        {timerState !== 'idle' && (
          <button
            onClick={resetTimer}
            className="p-3 rounded-xl hover:bg-[var(--hover)] text-[var(--text-tertiary)] transition-colors"
            title="重置"
          >
            <RotateCcw size={18} />
          </button>
        )}
      </div>

      {/* Session presets */}
      {timerState === 'idle' && (
        <div className="flex gap-2 mb-6">
          {[15, 25, 45].map((mins) => (
            <button
              key={mins}
              onClick={() => {
                resetTimer()
                usePomodoroStore.setState({ minutes: mins, seconds: 0, totalMinutes: mins, isBreak: false })
              }}
              className={`text-sm px-4 py-1.5 rounded-full transition-all font-medium ${
                totalMinutes === mins && !isBreak
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--hover)] border border-[var(--border)]'
              }`}
            >
              {mins} 分钟
            </button>
          ))}
        </div>
      )}

      {/* Task association */}
      <div className="w-full mb-2">
        <button
          onClick={() => setShowTaskSelect(!showTaskSelect)}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] transition-colors"
        >
          <Link2 size={14} />
          <span>{taskId && linkedTask ? `关联：${linkedTask.title.slice(0, 18)}${linkedTask.title.length > 18 ? '...' : ''}` : '关联任务（可选）'}</span>
        </button>
        {showTaskSelect && (
          <div className="px-3 pb-2 space-y-1 max-h-44 overflow-y-auto animate-scale-in">
            <button
              onClick={() => { setTaskId(null); setShowTaskSelect(false) }}
              className={`w-full text-left text-sm px-3 py-2 rounded-lg ${!taskId ? 'bg-[var(--accent-light)] text-[var(--accent)] font-medium' : 'text-[var(--text-secondary)] hover:bg-[var(--hover)]'}`}
            >
              无关联
            </button>
            {tasks.filter(t => !t.is_completed).slice(0, 10).map(t => (
              <button
                key={t.id}
                onClick={() => { setTaskId(t.id); setShowTaskSelect(false) }}
                className={`w-full text-left text-sm px-3 py-2 rounded-lg truncate ${taskId === t.id ? 'bg-[var(--accent-light)] text-[var(--accent)] font-medium' : 'text-[var(--text-secondary)] hover:bg-[var(--hover)]'}`}
              >
                {t.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="w-full border-t border-[var(--border)] pt-5 space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--text-tertiary)]">本次完成</span>
          <span className="text-[var(--text-primary)] font-semibold tabular-nums">{sessions} 个番茄</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--text-tertiary)]">今日专注</span>
          <span className="text-[var(--text-primary)] font-semibold tabular-nums">{todayMinutes} 分钟</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--text-tertiary)]">状态</span>
          <span className={`font-medium ${isBreak ? 'text-green-500' : 'text-[var(--accent)]'}`}>
            {isBreak ? '休息中' : timerState === 'idle' ? '就绪' : '专注中'}
          </span>
        </div>
      </div>
    </div>
  )
}
