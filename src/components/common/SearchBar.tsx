import { useState, useRef, useEffect } from 'react'
import { useUIStore } from '@/stores/uiStore'
import { Search, X } from 'lucide-react'

export function SearchBar() {
  const { searchQuery, setSearchQuery } = useUIStore()
  const [localValue, setLocalValue] = useState(searchQuery)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  // Sync external searchQuery changes back to local
  useEffect(() => {
    setLocalValue(searchQuery)
  }, [searchQuery])

  const handleChange = (val: string) => {
    setLocalValue(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSearchQuery(val)
    }, 300)
  }

  const handleClear = () => {
    clearTimeout(debounceRef.current)
    setLocalValue('')
    setSearchQuery('')
  }

  return (
    <div className="relative flex items-center">
      <Search size={14} className="absolute left-2.5 text-[var(--text-tertiary)]" />
      <input
        data-search-input
        type="text"
        value={localValue}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="搜索任务..."
        className="w-48 text-xs pl-7 pr-6 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/20 transition-all"
      />
      {localValue && (
        <button
          onClick={handleClear}
          className="absolute right-1.5 p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}
