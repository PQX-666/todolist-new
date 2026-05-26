import { useEffect } from 'react'
import { useUIStore } from './stores/uiStore'
import { useProjectStore } from './stores/projectStore'
import { useTaskStore } from './stores/taskStore'
import { useTagStore } from './stores/tagStore'
import { AppLayout } from './components/layout/AppLayout'

export default function App() {
  const isDarkMode = useUIStore((s) => s.isDarkMode)
  const loadProjects = useProjectStore((s) => s.loadProjects)
  const loadTasks = useTaskStore((s) => s.loadTasks)
  const loadTags = useTagStore((s) => s.loadTags)

  useEffect(() => {
    loadProjects()
    loadTasks()
    loadTags()
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode)
  }, [isDarkMode])

  // Listen for global shortcuts from main process
  useEffect(() => {
    const handleShortcut = (e: CustomEvent) => {
      if (e.detail === 'focusSearch') {
        useUIStore.getState().setSearchQuery('')
      }
    }
    // @ts-ignore
    window.api?.on?.('shortcut:newTask', () => {
      // Focus the quick add input
      const input = document.querySelector<HTMLInputElement>('[data-quick-add]')
      input?.focus()
    })
  }, [])

  return <AppLayout />
}
