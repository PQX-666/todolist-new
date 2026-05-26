import { useEffect, useState } from 'react'
import type { Stats } from '@/types'
import { Trophy, Target, TrendingUp, CheckCircle2 } from 'lucide-react'

export function StatsPanel() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    window.api.tasks.getStats().then(setStats)
  }, [])

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--text-tertiary)] text-sm">
        加载中...
      </div>
    )
  }

  const maxDaily = Math.max(...stats.dailyStats.map(d => d.count), 1)

  // Get day-of-week labels
  const dayLabels = stats.dailyStats.map(d => {
    const day = new Date(d.date).getDay()
    return ['日', '一', '二', '三', '四', '五', '六'][day]
  })

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 animate-fade-in">
      {/* Hero stat */}
      <div className="text-center mb-2">
        <h2 className="text-2xl font-bold text-[var(--text-primary)]">数据统计</h2>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">你的效率一览</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/30 dark:to-indigo-800/20 rounded-xl p-4 border border-indigo-100 dark:border-indigo-800/30">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 size={16} className="text-indigo-500" />
            <span className="text-xs text-[var(--text-secondary)]">今日完成</span>
          </div>
          <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{stats.todayCompleted}</span>
          <span className="text-xs text-[var(--text-tertiary)] ml-1">个任务</span>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/20 rounded-xl p-4 border border-green-100 dark:border-green-800/30">
          <div className="flex items-center gap-2 mb-1">
            <Target size={16} className="text-green-500" />
            <span className="text-xs text-[var(--text-secondary)]">完成率</span>
          </div>
          <span className="text-3xl font-bold text-green-600 dark:text-green-400">{stats.completionRate}</span>
          <span className="text-xs text-[var(--text-tertiary)] ml-1">%</span>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/30 dark:to-amber-800/20 rounded-xl p-4 border border-amber-100 dark:border-amber-800/30">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-amber-500" />
            <span className="text-xs text-[var(--text-secondary)]">本周完成</span>
          </div>
          <span className="text-3xl font-bold text-amber-600 dark:text-amber-400">{stats.weekCompleted}</span>
          <span className="text-xs text-[var(--text-tertiary)] ml-1">个任务</span>
        </div>
        <div className="bg-gradient-to-br from-rose-50 to-rose-100 dark:from-rose-900/30 dark:to-rose-800/20 rounded-xl p-4 border border-rose-100 dark:border-rose-800/30">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={16} className="text-rose-500" />
            <span className="text-xs text-[var(--text-secondary)]">总计完成</span>
          </div>
          <span className="text-3xl font-bold text-rose-600 dark:text-rose-400">{stats.totalCompleted}</span>
          <span className="text-xs text-[var(--text-tertiary)] ml-1">个任务</span>
        </div>
      </div>

      {/* Daily chart */}
      <div className="bg-[var(--bg-secondary)] rounded-xl p-4 border border-[var(--border)]">
        <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-3">过去 14 天完成趋势</h3>
        <div className="flex items-end justify-between gap-1" style={{ height: 120 }}>
          {stats.dailyStats.map((d, i) => {
            const height = d.count > 0 ? Math.max((d.count / maxDaily) * 100, 8) : 2
            const today = new Date().toISOString().split('T')[0]
            const isToday = d.date === today
            return (
              <div key={d.date} className="flex flex-col items-center flex-1 gap-1">
                <span className="text-[10px] text-[var(--text-tertiary)] tabular-nums">{d.count || ''}</span>
                <div
                  className="w-full rounded-t-sm transition-all duration-300"
                  style={{
                    height: `${height}%`,
                    backgroundColor: isToday ? 'var(--accent)' : d.count > 0 ? 'var(--accent)' : 'var(--border)',
                    opacity: isToday ? 1 : d.count > 0 ? 0.6 : 0.3,
                  }}
                />
                <span className={`text-[11px] mt-1 ${isToday ? 'text-[var(--accent)] font-medium' : 'text-[var(--text-tertiary)]'}`}>
                  {dayLabels[i]}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-[var(--bg-secondary)] rounded-xl p-4 border border-[var(--border)]">
        <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-3">活跃度热力图</h3>
        <div className="flex gap-1 flex-wrap">
          {stats.dailyStats.map((d) => {
            const intensity =
              d.count >= 5 ? 4 :
              d.count >= 3 ? 3 :
              d.count >= 2 ? 2 :
              d.count >= 1 ? 1 : 0
            return (
              <div
                key={d.date}
                className="w-7 h-7 rounded-sm transition-colors duration-200"
                title={`${d.date}: ${d.count} 任务`}
                style={{
                  backgroundColor: intensity === 0
                    ? 'var(--border)'
                    : `rgba(99,102,241,${0.2 + intensity * 0.2})`,
                }}
              />
            )
          })}
        </div>
        <div className="flex items-center justify-end gap-1 mt-2 text-[10px] text-[var(--text-tertiary)]">
          <span>少</span>
          {[0, 1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: i === 0 ? 'var(--border)' : `rgba(99,102,241,${0.2 + i * 0.2})` }}
            />
          ))}
          <span>多</span>
        </div>
      </div>

      {/* Project breakdown */}
      {stats.projectStats.length > 0 && (
        <div className="bg-[var(--bg-secondary)] rounded-xl p-4 border border-[var(--border)]">
          <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-3">项目完成排行</h3>
          <div className="space-y-2">
            {stats.projectStats.map((p) => (
              <div key={p.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                <span className="text-sm text-[var(--text-primary)] flex-1">{p.name}</span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">{p.count}</span>
                <div className="w-24 h-1.5 bg-[var(--bg-primary)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min((p.count / Math.max(...stats.projectStats.map(s => s.count))) * 100, 100)}%`,
                      backgroundColor: p.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
