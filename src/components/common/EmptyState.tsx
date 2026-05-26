import type { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  title: string
  description: string
}

export function EmptyState({ icon, title, description }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-[var(--text-tertiary)] mb-3 opacity-50">{icon}</div>
      <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-1">{title}</h3>
      <p className="text-xs text-[var(--text-tertiary)]">{description}</p>
    </div>
  )
}
