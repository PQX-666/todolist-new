import { useEffect, useState } from 'react'
import type { Stats } from '@/types'
import { Trophy, Target, TrendingUp, CheckCircle2 } from 'lucide-react'

export function StatsPanel() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    if (window.api) {
      window.api.tasks.getStats().then(setStats).catch((err: unknown) => {
        console.error('[StatsPanel] Failed to load stats:', err)
      })
    }
  }, [])

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--text-tertiary)] text-sm">
        加载中...
      </div>
    )
  }

  const maxDaily = Math.max(...stats.dailyStats.map(d => d.count), 1)

  const dayLabels = stats.dailyStats.map(d => ['日', '一', '二', '三', '四', '五', '六'][new Date(d.date).getDay()])

  const cards = [
    { icon: CheckCircle2, label: '今日完成', value: stats.todayCompleted, unit: '个任务', glow: 'rgba(0,240,255,0.2)', border: 'rgba(0,240,255,0.3)', text: 'var(--accent-cyan)' },
    { icon: Target, label: '完成率', value: stats.completionRate, unit: '%', glow: 'rgba(0,255,65,0.2)', border: 'rgba(0,255,65,0.3)', text: 'var(--accent-green)' },
    { icon: TrendingUp, label: '本周完成', value: stats.weekCompleted, unit: '个任务', glow: 'rgba(255,0,255,0.2)', border: 'rgba(255,0,255,0.3)', text: 'var(--accent-magenta)' },
    { icon: Trophy, label: '总计完成', value: stats.totalCompleted, unit: '个任务', glow: 'rgba(255,180,0,0.2)', border: 'rgba(255,180,0,0.3)', text: '#ffb400' },
  ]

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6 animate-fade-in">
      <div className="text-center mb-2">
        <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">数据统计</h2>
        <p className="text-sm text-[var(--text-tertiary)] mt-1">你的效率一览</p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ icon: Icon, label, value, unit, glow, border: brd, text }) => (
          <div
            key={label}
            className="cyber-panel rounded-xl p-5 border transition-all duration-300 hover:-translate-y-0.5"
            style={{
              borderColor: brd,
              boxShadow: `0 0 15px ${glow}, inset 0 0 15px ${glow.replace('0.2', '0.05')}`,
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Icon size={16} style={{ color: text }} />
              <span className="text-xs text-[var(--text-secondary)] font-medium">{label}</span>
              {label === '今日完成' && stats.todayCompleted > 5 && <span>🔥</span>}
            </div>
            <span className="text-3xl font-bold font-display" style={{ color: text }}>{value}</span>
            <span className="text-xs text-[var(--text-tertiary)] ml-1">{unit}</span>
          </div>
        ))}
      </div>

      {/* Trend chart */}
      <div className="bg-[var(--bg-elevated)] rounded-xl p-5 border border-[var(--border)] shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">过去 14 天完成趋势</h3>
        <div className="flex items-end justify-between gap-1.5" style={{ height: 120 }}>
          {stats.dailyStats.map((d, i) => {
            const height = d.count > 0 ? Math.max((d.count / maxDaily) * 100, 8) : 2
            const today = new Date().toISOString().split('T')[0]
            const isToday = d.date === today
            return (
              <div key={d.date} className="flex flex-col items-center flex-1 gap-1.5 group cursor-default">
                <span className="text-xs text-[var(--text-tertiary)] tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">{d.count}</span>
                <div className="relative w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-md transition-all duration-500 hover:brightness-110"
                    style={{
                      height: `${height}%`,
                      backgroundColor: isToday ? 'var(--accent)' : d.count > 0 ? 'var(--accent)' : 'var(--border)',
                      opacity: isToday ? 1 : d.count > 0 ? 0.5 : 0.2,
                    }}
                  />
                </div>
                <span className={`text-xs mt-1.5 ${isToday ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-tertiary)]'}`}>
                  {dayLabels[i]}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-[var(--bg-elevated)] rounded-xl p-5 border border-[var(--border)] shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">活跃度热力图</h3>
        <div className="flex gap-1.5 flex-wrap">
          {stats.dailyStats.map((d) => {
            const intensity = d.count >= 5 ? 4 : d.count >= 3 ? 3 : d.count >= 2 ? 2 : d.count >= 1 ? 1 : 0
            return (
              <div
                key={d.date}
                className="w-8 h-8 rounded-md transition-all duration-200 hover:scale-110 hover:shadow-sm"
                title={`${d.date}: ${d.count} 任务`}
                style={{
                  backgroundColor: intensity === 0 ? 'var(--border)' : `rgba(99,102,241,${0.15 + intensity * 0.2})`,
                }}
              />
            )
          })}
        </div>
        <div className="flex items-center justify-end gap-1.5 mt-3 text-xs text-[var(--text-tertiary)]">
          <span>少</span>
          {[0, 1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="w-4 h-4 rounded-md"
              style={{ backgroundColor: i === 0 ? 'var(--border)' : `rgba(99,102,241,${0.15 + i * 0.2})` }}
            />
          ))}
          <span>多</span>
        </div>
      </div>

      {/* Project breakdown */}
      {stats.projectStats.length > 0 && (
        <div className="bg-[var(--bg-elevated)] rounded-xl p-5 border border-[var(--border)] shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">项目完成排行</h3>
          <div className="space-y-3">
            {stats.projectStats.map((p) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                <span className="text-sm text-[var(--text-primary)] flex-1 font-medium">{p.name}</span>
                <span className="text-sm font-semibold text-[var(--text-secondary)] tabular-nums">{p.count}</span>
                <div className="w-28 h-2 bg-[var(--bg-primary)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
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
