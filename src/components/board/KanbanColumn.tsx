import { useState, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { BoardStage, Task } from '@/types'
import { KanbanCard } from './KanbanCard'
import { useBoardStore } from '@/stores/boardStore'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '../common/ConfirmDialog'

const KANBAN_CARD_HEIGHT = 88

interface Props {
  stage: BoardStage
  tasks: Task[]
  isLastStage: boolean
}

export function KanbanColumn({ stage, tasks, isLastStage }: Props) {
  const [showMenu, setShowMenu] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [addTitle, setAddTitle] = useState('')
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameName, setRenameName] = useState(stage.name)
  const [dragOver, setDragOver] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const columnRef = useRef<HTMLDivElement>(null)
  const createTask = useTaskStore((s) => s.createTask)
  const addTaskToStage = useBoardStore((s) => s.addTaskToStage)
  const updateStage = useBoardStore((s) => s.updateStage)
  const deleteStage = useBoardStore((s) => s.deleteStage)
  const moveTask = useBoardStore((s) => s.moveTask)
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const addToast = useUIStore((s) => s.addToast)

  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => columnRef.current,
    estimateSize: () => KANBAN_CARD_HEIGHT,
    overscan: 3,
  })

  const handleAddTask = async () => {
    if (!addTitle.trim()) return
    const task = await createTask({
      title: addTitle.trim(),
      project_id: selectedProjectId,
      stage: stage.name,
    })
    if (task) {
      addTaskToStage(task)
    }
    setAddTitle('')
    setShowAdd(false)
  }

  const handleRename = async () => {
    if (renameName.trim() && renameName !== stage.name) {
      await updateStage(stage.id, renameName.trim())
      addToast(`阶段已重命名为「${renameName.trim()}」`)
    }
    setIsRenaming(false)
  }

  const handleDelete = async () => {
    if (!selectedProjectId) return
    setShowMenu(false)
    setShowDeleteConfirm(true)
  }

  const confirmDelete = async () => {
    if (!selectedProjectId) return
    await deleteStage(stage.id, selectedProjectId)
    setShowDeleteConfirm(false)
    addToast(`阶段「${stage.name}」已删除`)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOver(true)
  }

  const handleDragLeave = () => setDragOver(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const taskId = e.dataTransfer.getData('text/kanban-task-id')
    if (taskId) {
      moveTask(taskId, stage.name)
    }
  }

  return (
    <div
      className={`flex flex-col w-72 flex-shrink-0 bg-[var(--glass-bg)] backdrop-blur-sm rounded-xl border transition-all duration-200 ${
        dragOver ? 'border-[var(--accent-cyan)] shadow-[0_0_20px_rgba(0,240,255,0.2)]' : 'border-[var(--glass-border)]'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        {isRenaming ? (
          <input
            type="text"
            value={renameName}
            onChange={(e) => setRenameName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setIsRenaming(false) }}
            className="flex-1 text-sm font-semibold bg-[var(--bg-primary)] border border-[var(--accent)] rounded-lg px-2 py-1 outline-none text-[var(--text-primary)]"
            autoFocus
          />
        ) : (
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            {isLastStage ? (
              <span className="text-lg">✅</span>
            ) : (
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: `var(--accent)` }} />
            )}
            <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">{stage.name}</h3>
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums bg-[var(--bg-primary)] px-1.5 py-0.5 rounded-full">{tasks.length}</span>
          </div>
        )}
        <div className="flex items-center gap-1 relative">
          <button
            onClick={() => setShowAdd(true)}
            className="p-1 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
            title="添加任务"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)] transition-colors"
          >
            <MoreHorizontal size={14} />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-full mt-1 w-32 bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-50 animate-scale-in">
              <button
                onClick={() => { setIsRenaming(true); setRenameName(stage.name); setShowMenu(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--hover)] transition-colors"
              >
                <Pencil size={13} /> 重命名
              </button>
              <button
                onClick={handleDelete}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors"
              >
                <Trash2 size={13} /> 删除
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Column body with virtualization */}
      <div ref={columnRef} className="flex-1 overflow-y-auto px-3 py-2 min-h-[80px]">
        {tasks.length === 0 && !dragOver ? (
          <div className="flex items-center justify-center py-8 text-xs text-[var(--text-tertiary)]">
            拖拽任务到此处
          </div>
        ) : (
          <div style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const task = tasks[virtualItem.index]
              return (
                <div
                  key={task.id}
                  data-index={virtualItem.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  <KanbanCard task={task} />
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add task inline */}
      {showAdd && (
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2 bg-[var(--bg-primary)] border border-[var(--accent)] ring-2 ring-[var(--accent)]/10 rounded-lg px-2 py-1.5">
            <input
              type="text"
              value={addTitle}
              onChange={(e) => setAddTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTask()
                if (e.key === 'Escape') { setShowAdd(false); setAddTitle('') }
              }}
              placeholder="新任务..."
              className="flex-1 text-sm bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              autoFocus
            />
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="删除阶段"
          message={tasks.length > 0 ? `「${stage.name}」中有 ${tasks.length} 个任务，这些任务将移到其他阶段。确认删除？` : `确认删除阶段「${stage.name}」？`}
          confirmLabel="删除"
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  )
}
