import { useEffect } from 'react'
import { useUIStore } from '@/stores/uiStore'

export function useTheme() {
  const isDarkMode = useUIStore((s) => s.isDarkMode)
  const toggleDarkMode = useUIStore((s) => s.toggleDarkMode)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode)
  }, [isDarkMode])

  return { isDarkMode, toggleDarkMode }
}
