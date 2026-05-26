import { useEffect, useState, useCallback } from 'react'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { TaskItem } from './TaskItem'
import { TaskForm } from './TaskForm'
import { EmptyState } from '../common/EmptyState'
import type { Task } from '@/types'
import { ListTodo, GripVertical } from 'lucide-react'

export function TaskList() {
  const { tasks, isLoading, loadTasks, searchTasks, reorderTasks } = useTaskStore()
  const selectedProjectId = useProjectStore((s) => s.selectedProjectId)
  const { currentView, searchQuery } = useUIStore()
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  useEffect(() => {
    if (searchQuery) {
      searchTasks(searchQuery)
    } else {
      loadTasks(currentView, selectedProjectId)
    }
  }, [currentView, selectedProjectId, searchQuery])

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

  const handleDragLeave = useCallback(() => {
    setDragOverId(null)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    const sourceId = dragId
    setDragId(null)
    setDragOverId(null)
    if (!sourceId || sourceId === targetId) return

    const ids = tasks.map(t => t.id)
    const fromIndex = ids.indexOf(sourceId)
    const toIndex = ids.indexOf(targetId)
    if (fromIndex === -1 || toIndex === -1) return

    ids.splice(fromIndex, 1)
    ids.splice(toIndex, 0, sourceId)
    reorderTasks(ids)

    // Optimistically reorder locally
    const reordered = [...tasks]
    const [item] = reordered.splice(fromIndex, 1)
    reordered.splice(toIndex, 0, item)
    useTaskStore.setState({ tasks: reordered })
  }, [tasks, dragId, reorderTasks])

  const handleDragEnd = () => {
    setDragId(null)
    setDragOverId(null)
  }

  return (
    <div className="flex flex-col h-full w-full">
      {!searchQuery && (
        <div className="px-6 pt-4 pb-1">
          <TaskForm parentId={null} projectId={selectedProjectId} />
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 pb-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-[var(--text-tertiary)] text-sm">
            加载中...
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<ListTodo size={40} />}
            title={searchQuery ? '无匹配结果' : '暂无任务'}
            description={searchQuery ? '换个关键词试试' : '在上方输入框添加新任务'}
          />
        ) : (
          <div className="space-y-0.5">
            {tasks.map((task) => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => handleDragStart(e, task.id)}
                onDragOver={(e) => handleDragOver(e, task.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, task.id)}
                onDragEnd={handleDragEnd}
                className={`rounded-lg transition-all ${
                  dragOverId === task.id ? 'border-t-2 border-[var(--accent)] -mt-0.5' : ''
                } ${dragId === task.id ? 'opacity-40' : 'opacity-100'}`}
              >
                <TaskItem task={task} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
