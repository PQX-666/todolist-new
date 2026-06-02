import { useUIStore } from '@/stores/uiStore'
import { X, AlertCircle, CheckCircle2, Info } from 'lucide-react'

const icons = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
}

const styles = {
  error: 'bg-[#1a0a0a] border-[#ff3333]/30 text-[#ff6666] shadow-[0_0_15px_rgba(255,51,51,0.15)]',
  success: 'bg-[#0a1a0a] border-[#00ff41]/30 text-[#33ff66] shadow-[0_0_15px_rgba(0,255,65,0.15)]',
  info: 'bg-[#0a0a1a] border-[#00f0ff]/30 text-[#33f0ff] shadow-[0_0_15px_rgba(0,240,255,0.15)]',
}

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts)
  const removeToast = useUIStore((s) => s.removeToast)

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => {
        const Icon = icons[toast.type]
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border backdrop-blur-md min-w-72 transition-all duration-300 ${
              toast.exiting ? 'opacity-0 translate-x-5' : 'animate-fade-in'
            } ${styles[toast.type]}`}
          >
            <Icon size={16} className="flex-shrink-0" />
            <span className="flex-1 text-sm font-mono">{toast.message}</span>
            {toast.action && (
              <button
                onClick={() => { toast.action!.onClick(); removeToast(toast.id) }}
                className="px-2 py-0.5 rounded font-medium hover:opacity-70 text-sm border border-current"
              >
                {toast.action.label}
              </button>
            )}
            <button
              onClick={() => removeToast(toast.id)}
              className="p-0.5 rounded hover:opacity-70 flex-shrink-0"
              aria-label="关闭通知"
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
