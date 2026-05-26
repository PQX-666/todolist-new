import { useState } from 'react'
import { useProjectStore } from '@/stores/projectStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { ProjectForm } from './ProjectForm'
import { Hash, Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

export function ProjectList() {
  const { projects, selectProject, selectedProjectId, deleteProject } = useProjectStore()
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const setView = useUIStore((s) => s.setView)
  const [showForm, setShowForm] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [editingProject, setEditingProject] = useState<string | null>(null)

  const handleSelect = (projectId: string) => {
    selectProject(projectId)
    setView('inbox')
    loadTasks('inbox', projectId)
  }

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    setContextMenu({ id, x: e.clientX, y: e.clientY })
  }

  const handleDelete = (id: string) => {
    deleteProject(id)
    setContextMenu(null)
  }

  const nonInboxProjects = projects.filter(p => !p.is_inbox)

  return (
    <div>
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-xs font-medium text-[var(--text-tertiary)]">项目</span>
        <button
          onClick={() => setShowForm(!showForm)}
          className="p-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="space-y-0.5">
        {nonInboxProjects.map((project) => (
          <button
            key={project.id}
            onClick={() => handleSelect(project.id)}
            onContextMenu={(e) => handleContextMenu(e, project.id)}
            className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-sm transition-colors ${
              selectedProjectId === project.id
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Hash size={14} style={{ color: selectedProjectId === project.id ? undefined : project.color }} />
            <span className="truncate">{project.name}</span>
          </button>
        ))}
      </div>

      {showForm && <ProjectForm onDone={() => setShowForm(false)} />}

      {/* Context menu */}
      {contextMenu && (
        <div
          className="fixed bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={() => setContextMenu(null)}
        >
          <button
            onClick={() => { setEditingProject(contextMenu.id); setContextMenu(null) }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--hover)]"
          >
            <Pencil size={14} /> 重命名
          </button>
          <button
            onClick={() => handleDelete(contextMenu.id)}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--danger)] hover:bg-[var(--hover)]"
          >
            <Trash2 size={14} /> 删除
          </button>
        </div>
      )}
    </div>
  )
}
