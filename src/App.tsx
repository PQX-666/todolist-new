import { useEffect } from 'react'
import { useUIStore } from './stores/uiStore'
import { useProjectStore } from './stores/projectStore'
import { useTaskStore } from './stores/taskStore'
import { useTagStore } from './stores/tagStore'
import { AppLayout } from './components/layout/AppLayout'
import { ToastContainer } from './components/common/Toast'
import { ErrorBoundary } from './components/common/ErrorBoundary'

export default function App() {
  const loadProjects = useProjectStore((s) => s.loadProjects)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const loadTags = useTagStore((s) => s.loadTags)
  const addToast = useUIStore((s) => s.addToast)
  const error = useTaskStore((s) => s.error)
  const clearError = useTaskStore((s) => s.clearError)
  const setAccentColor = useUIStore((s) => s.setAccentColor)

  useEffect(() => {
    const saved = localStorage.getItem('accentColor')
    if (saved) setAccentColor(saved)

    const checkApi = () => {
      if (window.api) {
        loadProjects()
        loadTasks()
        loadTags()
      } else {
        setTimeout(checkApi, 200)
      }
    }
    checkApi()
  }, [])

  // Show error toast when store has error
  useEffect(() => {
    if (error) {
      addToast(error, 'error')
      clearError()
    }
  }, [error])

  // Due task reminder check (every 5 minutes)
  useEffect(() => {
    const checkReminders = async () => {
      try {
        const tasks = await window.api.tasks.getByView('today')
        const dueTasks = tasks.filter(t => t.due_time)
        // Notify for tasks with time in the next hour
        if (dueTasks.length > 0 && 'Notification' in window && Notification.permission !== 'denied') {
          if (Notification.permission === 'default') {
            await Notification.requestPermission()
          }
          if (Notification.permission === 'granted') {
            const highPriorityDue = dueTasks.filter(t => t.priority === 3)
            if (highPriorityDue.length > 0) {
              new Notification('📋 即将到期的高优先级任务', {
                body: highPriorityDue.map(t => t.title).join('、'),
              })
            }
          }
        }
        // Count overdue tasks
        const overdue = tasks.filter(t => !t.due_time && t.priority === 3)
        if (overdue.length > 0 && (new Date().getHours() === 9 || new Date().getHours() === 14)) {
          addToast(`今日有 ${overdue.length} 个高优先级任务待完成`, 'info')
        }
      } catch (err) {
        console.error('[App] Failed to check reminders:', err)
      }
    }
    checkReminders()
    const interval = setInterval(checkReminders, 300000) // every 5 min
    return () => clearInterval(interval)
  }, [])

  return (
    <ErrorBoundary>
      <AppLayout />
      <ToastContainer />
    </ErrorBoundary>
  )
}
