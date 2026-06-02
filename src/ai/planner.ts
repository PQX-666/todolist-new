import { chat } from './client'
import { PLAN_DAY_PROMPT } from './prompts'
import type { Task } from '@/types'

interface PlanResult {
  summary: string
  suggestions: { time: string; task: string; reason: string }[]
  tip: string
}

export async function aiPlanDay(tasks: Task[], apiKey: string): Promise<PlanResult | null> {
  if (!apiKey || tasks.length === 0) return null

  const taskData = tasks.map(t => ({
    title: t.title,
    priority: t.priority,
    due_date: t.due_date,
  }))

  try {
    const response = await chat(apiKey, PLAN_DAY_PROMPT, JSON.stringify(taskData), { jsonMode: true, maxTokens: 1500 })
    return JSON.parse(response)
  } catch {
    return null
  }
}
