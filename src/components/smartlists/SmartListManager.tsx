import { useState, useEffect } from 'react'
import type { SmartList } from '@/types'
import { useTaskStore } from '@/stores/taskStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUIStore } from '@/stores/uiStore'
import { Plus, Pencil, Trash2, X, Check, List, Filter } from 'lucide-react'

interface FilterConfig {
  priority?: number | null
  project_id?: string | null
  tag_id?: string | null
  has_date?: boolean
}

export function SmartListManager() {
  const [lists, setLists] = useState<SmartList[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [configId, setConfigId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const filterTasks = useTaskStore((s) => s.filterTasks)
  const setView = useUIStore((s) => s.setView)
  const addToast = useUIStore((s) => s.addToast)
  const projects = useProjectStore((s) => s.projects)
  const [allTags, setAllTags] = useState<{ id: string; name: string; color: string }[]>([])

  // Filter config state
  const [cfgPriority, setCfgPriority] = useState<number | null>(null)
  const [cfgProject, setCfgProject] = useState<string | null>(null)
  const [cfgTag, setCfgTag] = useState<string | null>(null)
  const [cfgHasDate, setCfgHasDate] = useState(false)

  const loadLists = async () => {
    if (!window.api) return
    setLists(await window.api.smartlists.getAll())
  }

  useEffect(() => { loadLists() }, [])

  useEffect(() => {
    if (window.api) {
      window.api.tags.getAll().then(setAllTags)
    }
  }, [lists.length])

  const handleCreate = async () => {
    if (!name.trim() || !window.api) return
    await window.api.smartlists.create(name.trim(), JSON.stringify({}), 'List')
    setName('')
    setShowCreate(false)
    loadLists()
    addToast('智能列表已创建')
  }

  const handleRename = async (id: string) => {
    if (!name.trim() || !window.api) return
    await window.api.smartlists.update(id, { name: name.trim() })
    setEditingId(null)
    setName('')
    loadLists()
  }

  const handleDelete = async (id: string, listName: string) => {
    if (!confirm(`删除智能列表「${listName}」？`)) return
    if (!window.api) return
    await window.api.smartlists.delete(id)
    loadLists()
    addToast('智能列表已删除')
  }

  const handleClick = async (list: SmartList) => {
    const filters = JSON.parse(list.filters_json || '{}')
    await filterTasks(filters)
    setView('all')
  }

  const openFilterConfig = (list: SmartList) => {
    const filters: FilterConfig = JSON.parse(list.filters_json || '{}')
    setCfgPriority(filters.priority ?? null)
    setCfgProject(filters.project_id ?? null)
    setCfgTag(filters.tag_id ?? null)
    setCfgHasDate(filters.has_date ?? false)
    setConfigId(list.id)
  }

  const saveFilterConfig = async () => {
    if (!configId || !window.api) return
    const filters: FilterConfig = {}
    if (cfgPriority !== null && cfgPriority !== undefined) filters.priority = cfgPriority
    if (cfgProject) filters.project_id = cfgProject
    if (cfgTag) filters.tag_id = cfgTag
    if (cfgHasDate) filters.has_date = true
    await window.api.smartlists.update(configId, { filters_json: JSON.stringify(filters) })
    setConfigId(null)
    loadLists()
    addToast('筛选条件已保存')
  }

  return (
    <div className="space-y-0.5 px-2">
      {lists.map(list => (
        <div key={list.id}>
          <div className="flex items-center gap-2 group">
            {editingId === list.id ? (
              <div className="flex items-center gap-1 flex-1">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleRename(list.id); if (e.key === 'Escape') setEditingId(null) }}
                  className="flex-1 text-sm bg-[var(--bg-elevated)] border border-[var(--accent)] rounded px-2 py-0.5 outline-none text-[var(--text-primary)]"
                  autoFocus
                />
                <button onClick={() => handleRename(list.id)} className="p-0.5 text-[var(--success)]"><Check size={12} /></button>
                <button onClick={() => setEditingId(null)} className="p-0.5 text-[var(--text-tertiary)]"><X size={12} /></button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleClick(list)}
                  className="flex-1 flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--hover)] hover:text-[var(--text-primary)] transition-colors text-left"
                >
                  <List size={14} />
                  <span className="truncate">{list.name}</span>
                </button>
                <div className="hidden group-hover:flex items-center gap-0.5">
                  <button
                    onClick={() => openFilterConfig(list)}
                    className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--accent)]"
                    title="筛选条件"
                  >
                    <Filter size={11} />
                  </button>
                  <button
                    onClick={() => { setEditingId(list.id); setName(list.name) }}
                    className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil size={11} />
                  </button>
                  <button
                    onClick={() => handleDelete(list.id, list.name)}
                    className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Filter config panel */}
          {configId === list.id && (
            <div className="ml-6 mt-1 mb-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] space-y-2">
              <div className="text-xs text-[var(--text-tertiary)] tracking-wide">筛选条件</div>

              <label className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-tertiary)] w-12">优先级</span>
                <select
                  value={cfgPriority ?? ''}
                  onChange={(e) => setCfgPriority(e.target.value ? Number(e.target.value) : null)}
                  className="flex-1 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="">不限</option>
                  <option value="3">! 高</option>
                  <option value="2">!! 中</option>
                  <option value="1">!!! 低</option>
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-tertiary)] w-12">项目</span>
                <select
                  value={cfgProject ?? ''}
                  onChange={(e) => setCfgProject(e.target.value || null)}
                  className="flex-1 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="">不限</option>
                  {projects.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-tertiary)] w-12">标签</span>
                <select
                  value={cfgTag ?? ''}
                  onChange={(e) => setCfgTag(e.target.value || null)}
                  className="flex-1 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="">不限</option>
                  {allTags.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <span className="text-[var(--text-tertiary)] w-12">有日期</span>
                <input
                  type="checkbox"
                  checked={cfgHasDate}
                  onChange={(e) => setCfgHasDate(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
              </label>

              <div className="flex gap-1 pt-1">
                <button onClick={saveFilterConfig} className="text-xs px-2 py-0.5 rounded bg-[var(--accent)] text-white">保存</button>
                <button onClick={() => setConfigId(null)} className="text-xs px-2 py-0.5 rounded hover:bg-[var(--hover)] text-[var(--text-secondary)]">取消</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {showCreate ? (
        <div className="flex items-center gap-1">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') { setShowCreate(false); setName('') } }}
            placeholder="列表名称..."
            className="flex-1 text-sm bg-[var(--bg-elevated)] border border-[var(--accent)] rounded px-2 py-0.5 outline-none text-[var(--text-primary)]"
            autoFocus
          />
          <button onClick={handleCreate} disabled={!name.trim()} className="p-0.5 text-[var(--accent)] disabled:opacity-40"><Check size={12} /></button>
          <button onClick={() => { setShowCreate(false); setName('') }} className="p-0.5 text-[var(--text-tertiary)]"><X size={12} /></button>
        </div>
      ) : (
        <button
          onClick={() => setShowCreate(true)}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm text-[var(--text-tertiary)] hover:bg-[var(--hover)] hover:text-[var(--text-secondary)] transition-colors"
        >
          <Plus size={14} />
          <span>新建智能列表</span>
        </button>
      )}
    </div>
  )
}
