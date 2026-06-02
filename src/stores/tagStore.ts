import { create } from 'zustand'
import type { Tag } from '@/types'

interface TagState {
  tags: Tag[]
  isLoading: boolean
  loadTags: () => Promise<void>
  createTag: (name: string, color: string) => Promise<void>
  updateTag: (id: string, data: Partial<Tag>) => Promise<void>
  deleteTag: (id: string) => Promise<void>
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  isLoading: false,

  loadTags: async () => {
    if (!window.api) return
    set({ isLoading: true })
    try {
      const tags = await window.api.tags.getAllWithTaskCount()
      set({ tags, isLoading: false })
    } catch (err) {
      console.error('[TagStore] loadTags:', err)
      set({ isLoading: false })
    }
  },

  createTag: async (name, color) => {
    if (!window.api) return
    try {
      const tag = await window.api.tags.create(name, color)
      set({ tags: [...get().tags, { ...tag, task_count: 0 }] })
    } catch (err) {
      console.error('[TagStore] createTag:', err)
    }
  },

  updateTag: async (id, data) => {
    if (!window.api) return
    try {
      const updated = await window.api.tags.update(id, data)
      set({ tags: get().tags.map(t => t.id === id ? { ...t, ...updated } : t) })
    } catch (err) {
      console.error('[TagStore] updateTag:', err)
    }
  },

  deleteTag: async (id) => {
    if (!window.api) return
    try {
      await window.api.tags.delete(id)
      set({ tags: get().tags.filter(t => t.id !== id) })
    } catch (err) {
      console.error('[TagStore] deleteTag:', err)
    }
  },
}))
