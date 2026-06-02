import { useEffect, useState, useCallback, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { TaskItem } from './TaskItem'
import { TaskForm } from './TaskForm'
import { CommandCenter } from '../ai/CommandCenter'
import { useAIStore } from '@/stores/aiStore'
import { EmptyState } from '../common/EmptyState'
import { ListTodo, Trash2, Flag, Calendar } from 'lucide-react'
import { format, addDays } from 'date-fns'
import { ConfirmDialog } from '../common/ConfirmDialog'

const TASK_ITEM_HEIGHT = 48

export function TaskList() {
  const { tasks, isLoading, loadTasks, searchTasks, reorderTasks, selectTask, selectedTask, selectedTaskIds, toggleSelectTaskId, toggleRangeSelect, clearSelection, deleteTask, toggleComplete, batchUpdate, batchDelete } = useTaskStore()
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const { currentView, searchQuery } = useUIStore()
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (searchQuery) {
      searchTasks(searchQuery)
    } else {
      loadTasks(currentView, selectedProjectId)
    }
  }, [currentView, selectedProjectId, searchQuery])

  // Virtualizer
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => TASK_ITEM_HEIGHT,
    overscan: 5,
  })

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      const idx = tasks.findIndex(t => t.id === selectedTask?.id)

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault()
        const next = Math.min(idx + 1, tasks.length - 1)
        if (next >= 0 && next < tasks.length) { selectTask(tasks[next]); virtualizer.scrollToIndex(next, { align: 'auto' }) }
        return
      }
      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault()
        const prev = Math.max(idx - 1, 0)
        if (prev >= 0 && prev < tasks.length) { selectTask(tasks[prev]); virtualizer.scrollToIndex(prev, { align: 'auto' }) }
        return
      }
      if (e.key === ' ' && idx >= 0) {
        e.preventDefault()
        toggleComplete(tasks[idx].id)
        return
      }
      if (e.key === 'Enter' && idx >= 0) {
        e.preventDefault()
        selectTask(tasks[idx])
        return
      }
      if (e.key === 'Delete' && idx >= 0) {
        e.preventDefault()
        deleteTask(tasks[idx].id)
        return
      }
      if (['1', '2', '3'].includes(e.key) && idx >= 0) {
        e.preventDefault()
        const prio = { '1': 1, '2': 2, '3': 3 }[e.key] as number
        useTaskStore.getState().updateTask(tasks[idx].id, { priority: prio })
        return
      }
      if (e.key === 'd' && !e.ctrlKey && !e.metaKey && idx >= 0) {
        e.preventDefault()
        const today = new Date().toISOString().split('T')[0]
        useTaskStore.getState().updateTask(tasks[idx].id, { due_date: today })
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [tasks, selectedTask, virtualizer])

  const handleDragStart = useCallback((e: React.DragEvent, taskId: string) => {
    setDragId(taskId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', taskId)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, taskId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverId(taskId)
  }, [])

  const handleDragLeave = useCallback(() => { setDragOverId(null) }, [])

  const handleDrop = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    const sourceId = dragId
    setDragId(null)
    setDragOverId(null)
    if (!sourceId || sourceId === targetId) return
    const ids = tasks.map(t => t.id)
    const fromIdx = ids.indexOf(sourceId)
    const toIdx = ids.indexOf(targetId)
    if (fromIdx === -1 || toIdx === -1) return
    ids.splice(fromIdx, 1)
    ids.splice(toIdx, 0, sourceId)
    reorderTasks(ids)
    const reordered = [...tasks]
    const [item] = reordered.splice(fromIdx, 1)
    reordered.splice(toIdx, 0, item)
    useTaskStore.setState({ tasks: reordered })
  }, [tasks, dragId, reorderTasks])

  const allCompleted = currentView === 'today' && tasks.length === 0 && !isLoading && !searchQuery

  const selectedCount = selectedTaskIds.size
  const selectedIds = Array.from(selectedTaskIds)

  const handleTaskClick = (e: React.MouseEvent, taskId: string) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      toggleSelectTaskId(taskId)
      return
    }
    if (e.shiftKey) {
      e.preventDefault()
      toggleRangeSelect(taskId)
      return
    }
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="flex flex-col h-full w-full" role="list" aria-label="任务列表">
      {!searchQuery && (
        <div className="px-6 pt-4 pb-2">
          {useAIStore.getState().enabled ? (
            <CommandCenter />
          ) : (
            <TaskForm parentId={null} projectId={selectedProjectId} />
          )}
        </div>
      )}

      {/* Batch action bar */}
      {selectedCount > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)]/10 border-b border-[var(--accent)]/20 animate-scale-in">
          <span className="text-sm font-medium text-[var(--accent)]">已选 {selectedCount} 项</span>
          <div className="flex-1" />
          <button
            onClick={() => batchUpdate(selectedIds, { priority: 3 })}
            className="px-2 py-1 text-xs rounded-md bg-red-900/20 text-red-400 hover:bg-red-900/30 transition-colors flex items-center gap-1"
          >
            <Flag size={12} /> 高优先级
          </button>
          <button
            onClick={() => batchUpdate(selectedIds, { priority: 2 })}
            className="px-2 py-1 text-xs rounded-md bg-amber-900/20 text-amber-400 hover:bg-amber-900/30 transition-colors flex items-center gap-1"
          >
            <Flag size={12} /> 中优先级
          </button>
          <button
            onClick={() => batchUpdate(selectedIds, { due_date: today })}
            className="px-2 py-1 text-xs rounded-md bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--hover)] transition-colors flex items-center gap-1"
          >
            <Calendar size={12} /> 今天
          </button>
          <button
            onClick={() => batchUpdate(selectedIds, { due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd') })}
            className="px-2 py-1 text-xs rounded-md bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--hover)] transition-colors flex items-center gap-1"
          >
            <Calendar size={12} /> 明天
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="px-2 py-1 text-xs rounded-md bg-red-900/20 text-red-400 hover:bg-red-900/30 transition-colors flex items-center gap-1"
          >
            <Trash2 size={12} /> 删除
          </button>
          <button
            onClick={clearSelection}
            className="px-2 py-1 text-xs rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          >
            取消
          </button>
        </div>
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="批量删除任务"
          message={`确认删除 ${selectedCount} 个任务？此操作不可撤销。`}
          confirmLabel="删除"
          onConfirm={() => { batchDelete(selectedIds); setShowDeleteConfirm(false) }}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      <div ref={listRef} className="flex-1 overflow-y-auto px-4 pb-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-[var(--text-tertiary)] text-sm">加载中...</div>
        ) : allCompleted ? (
          <EmptyState
            icon={<span className="text-5xl">🎉</span>}
            title="今日任务全部达成"
            description="干得漂亮！去日报看看今天的成果吧"
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<ListTodo size={40} />}
            title={searchQuery ? '无匹配结果' : '暂无任务'}
            description={searchQuery ? '换个关键词试试' : '在上方输入框添加新任务，支持自然语言'}
          />
        ) : (
          <div style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const task = tasks[virtualItem.index]
              return (
                <div
                  key={task.id}
                  data-index={virtualItem.index}
                  ref={virtualizer.measureElement}
                  draggable
                  onClick={(e) => handleTaskClick(e, task.id)}
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onDragOver={(e) => handleDragOver(e, task.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, task.id)}
                  onDragEnd={() => { setDragId(null); setDragOverId(null) }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                  className={`rounded-lg transition-all ${
                    dragOverId === task.id ? 'border-t-2 border-[var(--accent)] -mt-0.5' : ''
                  } ${dragId === task.id ? 'opacity-40' : 'opacity-100'} ${
                    selectedTaskIds.has(task.id) ? 'ring-2 ring-[var(--accent)] bg-[var(--accent-light)]' : ''
                  }`}
                >
                  <TaskItem task={task} />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
