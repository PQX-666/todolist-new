import { create } from 'zustand'
import type { Tag } from '@/types'

interface TagState {
  tags: Tag[]
  isLoading: boolean
  loadTags: () => Promise<void>
  createTag: (name: string, color: string) => Promise<void>
  deleteTag: (id: string) => Promise<void>
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  isLoading: false,

  loadTags: async () => {
    set({ isLoading: true })
    const tags = await window.api.tags.getAllWithTaskCount()
    set({ tags, isLoading: false })
  },

  createTag: async (name, color) => {
    const tag = await window.api.tags.create(name, color)
    set({ tags: [...get().tags, { ...tag, task_count: 0 }] })
  },

  deleteTag: async (id) => {
    await window.api.tags.delete(id)
    set({ tags: get().tags.filter(t => t.id !== id) })
  },
}))
