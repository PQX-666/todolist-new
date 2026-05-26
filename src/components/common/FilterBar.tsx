import { useState, useRef, useEffect } from 'react'
import { useTaskStore } from '@/stores/taskStore'
import { Filter, X } from 'lucide-react'

export function FilterBar() {
  const [open, setOpen] = useState(false)
  const filterTasks = useTaskStore((s) => s.filterTasks)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const ref = useRef<HTMLDivElement>(null)
  const [priority, setPriority] = useState<number | null>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleFilter = (p: number | null) => {
    setPriority(p)
    if (p !== null) {
      filterTasks({ priority: p })
    } else {
      loadTasks()
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
          priority !== null
            ? 'bg-[var(--accent-light)] text-[var(--accent)]'
            : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover)]'
        }`}
      >
        <Filter size={12} />
        <span>筛选</span>
        {priority !== null && (
          <X
            size={12}
            onClick={(e) => { e.stopPropagation(); handleFilter(null) }}
            className="text-[var(--text-tertiary)]"
          />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-50 w-40">
          <button onClick={() => { handleFilter(null); setOpen(false) }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--hover)] text-[var(--text-primary)]">全部</button>
          <button onClick={() => { handleFilter(3); setOpen(false) }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--hover)] text-red-500 font-medium">高优先级</button>
          <button onClick={() => { handleFilter(2); setOpen(false) }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--hover)] text-amber-500">中优先级</button>
          <button onClick={() => { handleFilter(1); setOpen(false) }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--hover)] text-blue-500">低优先级</button>
          <div className="border-t border-[var(--border)] my-1" />
          <button onClick={() => { filterTasks({ has_date: true }); setOpen(false) }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--hover)] text-[var(--text-primary)]">有截止日期</button>
        </div>
      )}
    </div>
  )
}
