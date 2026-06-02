import { useState, useEffect } from 'react'
import { useProjectStore } from '@/stores/projectStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUIStore } from '@/stores/uiStore'
import { ProjectForm } from './ProjectForm'
import { Plus, Pencil, Trash2, ChevronDown } from 'lucide-react'
import type { Project } from '@/types'

export function ProjectList() {
  const { projects, selectProject, selectedProjectId, deleteProject } = useProjectStore()
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const setView = useUIStore((s) => s.setView)
  const [showForm, setShowForm] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [projectCounts, setProjectCounts] = useState<Record<string, { total: number; done: number }>>({})
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())

  // Build tree: folders (no parent) first, then their children
  const folders = projects.filter(p => !p.is_inbox && !p.parent_id)
  const childProjects = projects.filter(p => !p.is_inbox && p.parent_id)
  useEffect(() => {
    const loadCounts = async () => {
      const counts: Record<string, { total: number; done: number }> = {}
      for (const p of projects) {
        try {
          const all = await window.api.tasks.getByProject(p.id)
          counts[p.id] = { total: all.length, done: all.filter(t => t.is_completed).length }
        } catch { counts[p.id] = { total: 0, done: 0 } }
      }
      setProjectCounts(counts)
    }
    if (projects.length > 0) loadCounts()
  }, [projects])

  const currentView = useUIStore((s) => s.currentView)

  const handleSelect = (projectId: string) => {
    selectProject(projectId)
    if (currentView === 'kanban') {
      // Stay in kanban, board will reload via useEffect on selectedProjectId
      return
    }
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

  const toggleFolder = (folderId: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev)
      if (next.has(folderId)) next.delete(folderId)
      else next.add(folderId)
      return next
    })
  }

  const renderProject = (project: Project, depth: number) => {
    const counts = projectCounts[project.id]
    const progress = counts && counts.total > 0 ? counts.done / counts.total : 0
    const hasChildren = childProjects.some(p => p.parent_id === project.id)
    const isExpanded = expandedFolders.has(project.id)
    const padLeft = 2.5 + depth * 12

    return (
      <div key={project.id}>
        <button
          onClick={() => hasChildren ? toggleFolder(project.id) : handleSelect(project.id)}
          onContextMenu={(e) => handleContextMenu(e, project.id)}
          className={`w-full px-2.5 py-2 rounded-lg text-sm transition-all duration-150 group relative ${
            selectedProjectId === project.id
              ? 'bg-[var(--accent)] text-white shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)]'
          }`}
          style={{ paddingLeft: `${padLeft}rem` }}
        >
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <ChevronDown size={10} className={`transition-transform duration-150 flex-shrink-0 ${isExpanded ? '' : '-rotate-90'}`} />
            ) : (
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: selectedProjectId === project.id ? '#fff' : project.color }}
              />
            )}
            <span className="truncate flex-1 text-left">{project.name}</span>
            {counts && (
              <span className={`text-xs tabular-nums ${selectedProjectId === project.id ? 'text-white/70' : 'text-[var(--text-tertiary)]'}`}>
                {counts.done}/{counts.total}
              </span>
            )}
          </div>
          {counts && counts.total > 0 && (
            <div className={`mt-1.5 h-1 rounded-full overflow-hidden ${selectedProjectId === project.id ? 'bg-white/20' : 'bg-[var(--border)]'}`}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progress * 100}%`,
                  backgroundColor: selectedProjectId === project.id ? '#fff' : project.color,
                }}
              />
            </div>
          )}
        </button>
        {hasChildren && isExpanded && childProjects.filter(p => p.parent_id === project.id).map(child => renderProject(child, depth + 1))}
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-xs font-semibold text-[var(--text-tertiary)] tracking-wide uppercase">项目</span>
        <button
          onClick={() => setShowForm(!showForm)}
          className="p-0.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="space-y-0.5">
        {folders.map((project) => renderProject(project, 0))}
        {/* Projects without a folder parent */}
        {childProjects.filter(p => !folders.some(f => f.id === p.parent_id)).map((project) => renderProject(project, 0))}
      </div>

      {showForm && <ProjectForm onDone={() => setShowForm(false)} />}

      {contextMenu && (
        <div
          className="fixed bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-50 animate-scale-in"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={() => setContextMenu(null)}
        >
          <button
            onClick={() => { setContextMenu(null) }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--hover)]"
          >
            <Pencil size={14} /> 重命名
          </button>
          <button
            onClick={() => handleDelete(contextMenu.id)}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--danger)] hover:bg-[var(--danger)]/10"
          >
            <Trash2 size={14} /> 删除
          </button>
        </div>
      )}
    </div>
  )
}
