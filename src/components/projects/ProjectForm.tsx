import { useState, useRef, useEffect } from 'react'
import { useProjectStore } from '@/stores/projectStore'

const colors = ['#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#84cc16', '#eab308', '#f97316', '#ef4444', '#ec4899', '#8b5cf6']

interface Props {
  onDone: () => void
  parentId?: string | null
}

export function ProjectForm({ onDone, parentId }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(colors[0])
  const [selectedParent, setSelectedParent] = useState<string | null>(parentId || null)
  const inputRef = useRef<HTMLInputElement>(null)
  const createProject = useProjectStore((s) => s.createProject)
  const projects = useProjectStore((s) => s.projects)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = async () => {
    if (!name.trim()) return
    await createProject(name.trim(), color, selectedParent)
    onDone()
  }

  const folders = projects.filter(p => !p.is_inbox && !p.parent_id)

  return (
    <div className="mt-1 px-2 py-2 rounded-md bg-[var(--bg-secondary)]">
      <input
        ref={inputRef}
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit()
          if (e.key === 'Escape') onDone()
        }}
        onBlur={handleSubmit}
        placeholder="项目名称"
        className="w-full text-xs px-2 py-1 rounded border border-[var(--border)] mb-2 bg-[var(--bg-primary)] text-[var(--text-primary)]"
      />
      {folders.length > 0 && (
        <select
          value={selectedParent || ''}
          onChange={(e) => setSelectedParent(e.target.value || null)}
          className="w-full text-xs px-2 py-1 rounded border border-[var(--border)] mb-2 bg-[var(--bg-primary)] text-[var(--text-primary)]"
        >
          <option value="">无父文件夹</option>
          {folders.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      )}
      <div className="flex gap-1 flex-wrap">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className="w-4 h-4 rounded-full transition-transform hover:scale-125"
            style={{
              backgroundColor: c,
              outline: color === c ? `2px solid ${c}` : 'none',
              outlineOffset: 2,
            }}
          />
        ))}
      </div>
    </div>
  )
}
