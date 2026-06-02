import type { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  title: string
  description: string
}

export function EmptyState({ icon, title, description }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-center mb-4 shadow-[0_0_15px_rgba(0,240,255,0.05)]">
        <div className="text-[var(--accent-cyan)] opacity-40">{icon}</div>
      </div>
      <h3 className="text-base font-semibold text-[var(--text-secondary)] mb-1.5">{title}</h3>
      <p className="text-sm text-[var(--text-tertiary)] max-w-64">{description}</p>
    </div>
  )
}
