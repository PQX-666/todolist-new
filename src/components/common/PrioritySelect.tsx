import { Flag } from 'lucide-react'

interface Props {
  value: number
  onChange: (priority: number) => void
}

const options = [
  { value: 0, label: '无优先级', color: 'text-[var(--text-tertiary)]' },
  { value: 3, label: '高', color: 'text-red-500' },
  { value: 2, label: '中', color: 'text-amber-500' },
  { value: 1, label: '低', color: 'text-blue-500' },
]

export function PrioritySelect({ value, onChange }: Props) {
  return (
    <div className="flex gap-1">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`text-xs px-2 py-0.5 rounded transition-colors ${
            value === opt.value
              ? 'bg-[var(--accent-light)] font-medium ' + opt.color
              : 'text-[var(--text-tertiary)] hover:bg-[var(--hover)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
