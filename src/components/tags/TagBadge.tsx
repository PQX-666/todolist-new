interface Props {
  name: string
  color: string
  onRemove?: () => void
}

export function TagBadge({ name, color, onRemove }: Props) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full text-white"
      style={{ backgroundColor: color }}
    >
      {name}
      {onRemove && (
        <button onClick={onRemove} className="hover:opacity-75">&times;</button>
      )}
    </span>
  )
}
