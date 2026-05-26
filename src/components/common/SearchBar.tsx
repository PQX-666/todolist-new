import { useUIStore } from '@/stores/uiStore'
import { Search, X } from 'lucide-react'

export function SearchBar() {
  const { searchQuery, setSearchQuery } = useUIStore()

  return (
    <div className="relative flex items-center">
      <Search size={14} className="absolute left-2 text-[var(--text-tertiary)]" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="搜索任务..."
        className="w-48 text-xs pl-7 pr-6 py-1 rounded-md border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)] transition-colors"
      />
      {searchQuery && (
        <button
          onClick={() => setSearchQuery('')}
          className="absolute right-1.5 p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}
