import { chat } from './client'
import { DECOMPOSE_TASK_PROMPT } from './prompts'
import { useTaskStore } from '@/stores/taskStore'

interface DecomposedResult {
  subtasks: { title: string; priority: number }[]
}

export async function aiDecomposeTask(taskTitle: string, apiKey: string): Promise<DecomposedResult | null> {
  if (!apiKey) return null
  try {
    const response = await chat(apiKey, DECOMPOSE_TASK_PROMPT, taskTitle, { jsonMode: true, maxTokens: 1000 })
    return JSON.parse(response)
  } catch {
    return null
  }
}

export async function decomposeAndCreate(parentTaskId: string, taskTitle: string, apiKey: string): Promise<boolean> {
  if (!apiKey) return false
  const result = await aiDecomposeTask(taskTitle, apiKey)
  if (!result || !result.subtasks.length) return false

  const store = useTaskStore.getState()
  for (const sub of result.subtasks) {
    await store.createTask({
      title: sub.title,
      parent_id: parentTaskId,
      priority: sub.priority,
    })
  }
  return true
}
