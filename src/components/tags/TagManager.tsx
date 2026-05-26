import { useState } from 'react'
import { useTagStore } from '@/stores/tagStore'
import { Plus, X } from 'lucide-react'

const TAG_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#78716c']

export function TagManager() {
  const { tags, createTag, deleteTag } = useTagStore()
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(TAG_COLORS[0])
  const [showForm, setShowForm] = useState(false)

  const handleCreate = async () => {
    if (!newName.trim()) return
    await createTag(newName.trim(), newColor)
    setNewName('')
    setNewColor(TAG_COLORS[0])
    setShowForm(false)
  }

  return (
    <div className="px-2 py-1">
      {tags.map((tag) => (
        <div key={tag.id} className="flex items-center gap-2 py-0.5 group">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: tag.color }} />
          <span className="text-xs text-[var(--text-secondary)] flex-1 truncate">{tag.name}</span>
          <span className="text-xs text-[var(--text-tertiary)]">{tag.task_count || 0}</span>
          <button
            onClick={() => deleteTag(tag.id)}
            className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-all"
          >
            <X size={10} />
          </button>
        </div>
      ))}

      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1 mt-1 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Plus size={12} /> 添加标签
        </button>
      )}

      {showForm && (
        <div className="mt-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') setShowForm(false)
            }}
            placeholder="标签名称"
            autoFocus
            className="w-full text-xs px-2 py-1 rounded border border-[var(--border)] mb-1 bg-[var(--bg-primary)] text-[var(--text-primary)]"
          />
          <div className="flex gap-1 mb-1">{TAG_COLORS.map(c => (
            <button key={c} onClick={() => setNewColor(c)} className="w-3.5 h-3.5 rounded-full hover:scale-125 transition-transform" style={{ backgroundColor: c, outline: newColor === c ? `2px solid ${c}` : 'none', outlineOffset: 1 }} />
          ))}</div>
          <div className="flex gap-1">
            <button onClick={handleCreate} className="text-xs px-2 py-0.5 rounded bg-[var(--accent)] text-white">添加</button>
            <button onClick={() => setShowForm(false)} className="text-xs px-2 py-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-secondary)]">取消</button>
          </div>
        </div>
      )}
    </div>
  )
}
