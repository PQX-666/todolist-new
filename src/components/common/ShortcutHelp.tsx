import { useEffect, useRef } from 'react'
import { X, Command } from 'lucide-react'

const isMac = navigator.platform.toUpperCase().includes('MAC')
const mod = isMac ? '⌘' : 'Ctrl'

const sections = [
  {
    title: '全局',
    shortcuts: [
      { keys: ['N'], desc: '聚焦快速添加输入框' },
      { keys: ['Esc'], desc: '关闭面板 / 清除搜索' },
      { keys: [mod, 'K'], desc: '打开命令面板' },
      { keys: [mod, 'Shift', 'K'], desc: '打开 AI 命令中心' },
      { keys: [mod, 'Z'], desc: '撤销任务完成' },
      { keys: ['?'], desc: '显示此帮助' },
      { keys: [mod, 'N'], desc: '新建任务（全局热键）' },
      { keys: [mod, 'Shift', 'F'], desc: '聚焦搜索框' },
    ],
  },
  {
    title: '任务列表导航',
    shortcuts: [
      { keys: ['J', '/', '↓'], desc: '下一个任务' },
      { keys: ['K', '/', '↑'], desc: '上一个任务' },
      { keys: ['Space'], desc: '切换完成' },
      { keys: ['Enter'], desc: '打开任务详情' },
      { keys: ['Delete'], desc: '删除选中任务' },
      { keys: ['1', '/', '2', '/', '3'], desc: '设置优先级 低/中/高' },
      { keys: ['D'], desc: '设为今天到期' },
    ],
  },
  {
    title: '任务操作',
    shortcuts: [
      { keys: ['右键'], desc: '打开上下文菜单' },
      { keys: ['hover', '▶'], desc: '一键开始番茄钟' },
    ],
  },
]

const KeyBadge = ({ children }: { children: string }) => (
  <kbd className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-md bg-[var(--bg-primary)] border border-[var(--border)] text-xs font-mono font-medium text-[var(--text-primary)] shadow-sm">
    {children}
  </kbd>
)

interface Props {
  onClose: () => void
}

export function ShortcutHelp({ onClose }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/30 backdrop-blur-sm animate-fade-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose() }}
    >
      <div className="bg-[var(--bg-elevated)] border border-[var(--border)] rounded-2xl shadow-2xl w-[500px] max-h-[80vh] overflow-y-auto animate-scale-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Command size={18} className="text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">键盘快捷键</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--hover)] text-[var(--text-tertiary)]">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-2.5">{section.title}</h3>
              <div className="space-y-2">
                {section.shortcuts.map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-[var(--text-secondary)]">{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((key, j) => (
                        <span key={j}>{key === '/' ? <span className="text-[var(--text-tertiary)] mx-0.5 text-xs">/</span> : <KeyBadge>{key}</KeyBadge>}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-3 border-t border-[var(--border)] text-center">
          <span className="text-xs text-[var(--text-tertiary)]">按 Esc 关闭</span>
        </div>
      </div>
    </div>
  )
}
