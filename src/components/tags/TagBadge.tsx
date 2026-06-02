interface Props {
  name: string
  color: string
  selected?: boolean
  onClick?: () => void
  onRemove?: () => void
}

export function TagBadge({ name, color, selected, onClick, onRemove }: Props) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full transition-all ${
        selected
          ? 'text-white shadow-sm'
          : 'text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border)] hover:border-[var(--accent)]'
      }`}
      style={selected ? { backgroundColor: color } : {}}
    >
      {name}
      {onRemove && (
        <span onClick={(e) => { e.stopPropagation(); onRemove() }} className="hover:opacity-75">&times;</span>
      )}
    </button>
  )
}
