import { useState, useRef, useEffect } from 'react'
import { format, addDays, startOfWeek, addWeeks, isToday, isSameDay } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

interface Props {
  value: string | null
  onChange: (date: string | null) => void
  placeholder?: string
}

export function DatePicker({ value, onChange, placeholder = '设置截止日期' }: Props) {
  const quickDates = [
  { label: '今天', date: new Date() },
  { label: '明天', date: addDays(new Date(), 1) },
  { label: '本周末', date: addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 6) },
  { label: '下周', date: addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), 1) },
]

  const [open, setOpen] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const displayText = value ? format(new Date(value), 'M月d日 EEEE', { locale: zhCN }) : placeholder

  // Generate calendar days
  const start = startOfWeek(currentMonth, { weekStartsOn: 1 })
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`text-sm px-2 py-0.5 rounded hover:bg-[var(--hover)] transition-colors ${
          value ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
        }`}
      >
        {displayText}
        {value && (
          <span
            onClick={(e) => { e.stopPropagation(); onChange(null) }}
            className="ml-1 text-[var(--text-tertiary)] hover:text-[var(--danger)]"
          >
            <X size={12} className="inline" />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg p-3 z-50 w-64">
          {/* Quick dates */}
          <div className="flex flex-wrap gap-1 mb-2">
            {quickDates.map(({ label, date }) => (
              <button
                key={label}
                onClick={() => { onChange(format(date, 'yyyy-MM-dd')); setOpen(false) }}
                className="text-xs px-2 py-0.5 rounded bg-[var(--bg-secondary)] hover:bg-[var(--accent-light)] text-[var(--text-primary)] transition-colors"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="border-t border-[var(--border)] my-2" />

          {/* Month nav */}
          <div className="flex items-center justify-between mb-2">
            <button onClick={() => setCurrentMonth(addDays(currentMonth, -30))} className="p-0.5 hover:bg-[var(--hover)] rounded">
              <ChevronLeft size={14} />
            </button>
            <span className="text-sm font-medium">{format(currentMonth, 'yyyy年 M月')}</span>
            <button onClick={() => setCurrentMonth(addDays(currentMonth, 30))} className="p-0.5 hover:bg-[var(--hover)] rounded">
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
              <span key={d} className="text-xs text-[var(--text-tertiary)] py-0.5">{d}</span>
            ))}
            {days.map((day) => {
              const isCurrentMonth = day.getMonth() === currentMonth.getMonth()
              const isSelected = value && isSameDay(day, new Date(value))
              const isTodayDate = isToday(day)
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => { onChange(format(day, 'yyyy-MM-dd')); setOpen(false) }}
                  className={`text-xs py-1 rounded transition-colors ${
                    !isCurrentMonth ? 'text-[var(--text-tertiary)] opacity-30' :
                    isSelected ? 'bg-[var(--accent)] text-white' :
                    isTodayDate ? 'bg-[var(--accent-light)] text-[var(--accent)] font-bold' :
                    'hover:bg-[var(--hover)] text-[var(--text-primary)]'
                  }`}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
