import { Repeat, X } from 'lucide-react'

interface Props {
  isRecurring: number
  recurringType: string | null
  recurringInterval: number
  onChange: (data: { is_recurring: number; recurring_type: string | null; recurring_interval: number }) => void
}

const options = [
  { value: 'daily', label: '每天' },
  { value: 'weekdays', label: '工作日' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
]

export function RecurringSelect({ isRecurring, recurringType, recurringInterval, onChange }: Props) {
  return (
    <div className="flex items-center gap-2 text-sm flex-wrap">
      <Repeat size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
      {!isRecurring ? (
        <button
          onClick={() => onChange({ is_recurring: 1, recurring_type: 'daily', recurring_interval: 1 })}
          className="text-xs px-2 py-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover)] transition-colors"
        >
          设置重复...
        </button>
      ) : (
        <div className="flex items-center gap-1 flex-wrap">
          <select
            value={recurringType || 'daily'}
            onChange={(e) => onChange({ is_recurring: 1, recurring_type: e.target.value, recurring_interval: recurringInterval })}
            className="text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded px-1.5 py-0.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {options.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {recurringType === 'daily' || recurringType === 'monthly' ? (
            <div className="flex items-center gap-0.5 text-xs text-[var(--text-secondary)]">
              <span>每</span>
              <input
                type="number"
                min={1} max={99}
                value={recurringInterval}
                onChange={(e) => onChange({ is_recurring: 1, recurring_type: recurringType, recurring_interval: parseInt(e.target.value) || 1 })}
                className="w-10 text-xs text-center bg-[var(--bg-primary)] border border-[var(--border)] rounded px-1 py-0.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <span>{recurringType === 'daily' ? '天' : '个月'}</span>
            </div>
          ) : null}
          <button
            onClick={() => onChange({ is_recurring: 0, recurring_type: null, recurring_interval: 1 })}
            className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--danger)]"
          >
            <X size={12} />
          </button>
        </div>
      )}
    </div>
  )
}
