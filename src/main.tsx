import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Global unhandled error capture
window.addEventListener('error', (event) => {
  console.error('[Global Error]', event.error || event.message)
  try {
    import('./stores/uiStore').then(({ useUIStore }) => {
      useUIStore.getState().addToast(`发生错误: ${event.message}`, 'error')
    })
  } catch {
    // Store not available yet
  }
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Rejection]', event.reason)
  try {
    import('./stores/uiStore').then(({ useUIStore }) => {
      const msg = event.reason instanceof Error ? event.reason.message : String(event.reason)
      useUIStore.getState().addToast(`操作失败: ${msg}`, 'error')
    })
  } catch {
    // Store not available yet
  }
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
