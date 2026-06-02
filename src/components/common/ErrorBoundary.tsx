import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-primary)]">
          <div className="text-center cyber-panel p-8 rounded-2xl max-w-md">
            <AlertTriangle size={48} className="text-[var(--accent-magenta)] mx-auto mb-4" />
            <h1 className="text-lg font-bold text-[var(--text-primary)] mb-2 font-display">
              系统异常
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mb-4 font-mono">
              {this.state.error?.message || '发生了未知错误'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null })
                window.location.reload()
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/30 text-[var(--accent-cyan)] text-sm font-mono hover:bg-[var(--accent-cyan)]/20 transition-all"
            >
              <RefreshCw size={14} />
              重新加载
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
