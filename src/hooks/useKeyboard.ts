import { useEffect, useCallback } from 'react'

export function useKeyboard(key: string, handler: () => void, deps: any[] = []) {
  const callback = useCallback(handler, deps)

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.key === key && !e.target || !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault()
        callback()
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [key, callback])
}
