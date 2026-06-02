import { useEffect, useState } from 'react'
import { useBoardStore } from '@/stores/boardStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { KanbanColumn } from './KanbanColumn'
import { Plus, Layout } from 'lucide-react'

export function KanbanBoard() {
  const { stages, tasksByStage, isLoading, loadBoard, createStage } = useBoardStore()
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const projects = useProjectStore((s) => s.projects)
  const addToast = useUIStore((s) => s.addToast)
  const [showNewStage, setShowNewStage] = useState(false)
  const [newStageName, setNewStageName] = useState('')

  useEffect(() => {
    if (selectedProjectId) {
      loadBoard(selectedProjectId)
    }
  }, [selectedProjectId])

  const selectedProject = projects.find(p => p.id === selectedProjectId)

  if (!selectedProjectId || !selectedProject) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4 animate-fade-in">
          <div className="w-20 h-20 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center mx-auto shadow-sm">
            <Layout size={36} className="text-[var(--text-tertiary)] opacity-40" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-secondary)]">看板视图</h2>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">请先在侧边栏选择一个项目</p>
          </div>
        </div>
      </div>
    )
  }

  const handleCreateStage = async () => {
    if (!newStageName.trim()) return
    if (stages.some(s => s.name === newStageName.trim())) {
      addToast('已存在同名阶段', 'error')
      return
    }
    await createStage(selectedProjectId, newStageName.trim())
    setNewStageName('')
    setShowNewStage(false)
    addToast(`已添加阶段「${newStageName.trim()}」`)
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-[var(--text-tertiary)]">加载看板...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-x-auto overflow-y-hidden">
      <div className="flex gap-4 p-6 h-full items-start min-w-max">
        {stages.map((stage, idx) => (
          <KanbanColumn
            key={stage.id}
            stage={stage}
            tasks={tasksByStage[stage.name] || []}
            isLastStage={idx === stages.length - 1}
          />
        ))}

        {/* Add stage button */}
        {showNewStage ? (
          <div className="flex flex-col w-72 flex-shrink-0 bg-[var(--bg-elevated)] rounded-xl border border-[var(--accent)] ring-2 ring-[var(--accent)]/10 p-3 animate-scale-in">
            <input
              type="text"
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateStage()
                if (e.key === 'Escape') { setShowNewStage(false); setNewStageName('') }
              }}
              placeholder="阶段名称..."
              className="text-sm bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] mb-2"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleCreateStage}
                disabled={!newStageName.trim()}
                className="text-xs px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                添加
              </button>
              <button
                onClick={() => { setShowNewStage(false); setNewStageName('') }}
                className="text-xs px-3 py-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--hover)] transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowNewStage(true)}
            className="flex flex-col items-center justify-center w-72 flex-shrink-0 min-h-[120px] bg-[var(--bg-elevated)]/50 border-2 border-dashed border-[var(--border)] rounded-xl hover:border-[var(--accent)]/40 hover:bg-[var(--bg-elevated)] transition-all group"
          >
            <Plus size={20} className="text-[var(--text-tertiary)] group-hover:text-[var(--accent)] transition-colors mb-1" />
            <span className="text-sm text-[var(--text-tertiary)] group-hover:text-[var(--accent)] transition-colors">添加阶段</span>
          </button>
        )}
      </div>
    </div>
  )
}
