import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'

export interface ContextMenuAction {
  label: string
  onClick: () => void
  danger?: boolean
  children?: ContextMenuAction[]
}

interface Props {
  x: number
  y: number
  items: ContextMenuAction[]
  onClose: () => void
}

function MenuInner({ x, y, items, onClose, onSubMenu }: Props & { onSubMenu?: (items: ContextMenuAction[], rect: DOMRect) => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const keyHandler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', keyHandler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [onClose])

  const style: React.CSSProperties = { left: x, top: y }
  if (typeof window !== 'undefined') {
    if (y + 240 > window.innerHeight) style.top = Math.max(4, y - 200)
    if (x + 180 > window.innerWidth) style.left = Math.max(4, x - 180)
  }

  return (
    <div
      ref={ref}
      className="fixed bg-[var(--bg-elevated)] border border-[var(--border)] rounded-lg shadow-lg py-1 z-[100] min-w-36 animate-scale-in backdrop-blur-sm"
      style={style}
    >
      {items.map((item, i) => {
        if (item.label === '-') {
          return <div key={i} className="border-t border-[var(--border)] my-1" />
        }
        return (
          <button
            key={i}
            onClick={() => { item.onClick(); if (!item.children) onClose() }}
            onMouseEnter={(e) => {
              if (item.children && onSubMenu) {
                onSubMenu(item.children, e.currentTarget.getBoundingClientRect())
              }
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-sm transition-colors ${
              item.danger
                ? 'text-[var(--danger)] hover:bg-[var(--danger)]/10'
                : 'text-[var(--text-primary)] hover:bg-[var(--hover)]'
            }`}
          >
            <span>{item.label}</span>
            {item.children && <ChevronRight size={12} className="text-[var(--text-tertiary)]" />}
          </button>
        )
      })}
    </div>
  )
}

export function ContextMenu({ x, y, items, onClose }: Props) {
  const [subItems, setSubItems] = useState<ContextMenuAction[] | null>(null)
  const [subPos, setSubPos] = useState({ x: 0, y: 0 })

  const handleSubMenu = (children: ContextMenuAction[], rect: DOMRect) => {
    setSubItems(children)
    setSubPos({ x: rect.right + 4, y: rect.top })
  }

  return (
    <>
      <MenuInner x={x} y={y} items={items} onClose={onClose} onSubMenu={handleSubMenu} />
      {subItems && (
        <MenuInner
          x={subPos.x}
          y={subPos.y}
          items={subItems}
          onClose={() => setSubItems(null)}
        />
      )}
    </>
  )
}
