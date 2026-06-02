import { chat } from './client'
import { GENERATE_REPORT_PROMPT } from './prompts'
import type { Task, TimeLog } from '@/types'

interface ReportResult {
  summary: string
  highlights: string[]
  timeAnalysis: string
  suggestion: string
}

export async function aiGenerateReport(
  tasks: Task[],
  timeLogs: TimeLog[],
  period: '今日' | '本周' | '本月',
  apiKey: string
): Promise<ReportResult | null> {
  if (!apiKey) return null

  const input = JSON.stringify({
    tasks: tasks.map(t => ({ title: t.title, priority: t.priority, completed_at: t.completed_at })),
    timelogs: timeLogs.map(l => ({
      description: l.description,
      duration_minutes: l.duration_minutes,
      source: l.source,
    })),
    period,
  })

  try {
    const response = await chat(apiKey, GENERATE_REPORT_PROMPT, input, { jsonMode: true, maxTokens: 1500 })
    return JSON.parse(response)
  } catch {
    return null
  }
}
