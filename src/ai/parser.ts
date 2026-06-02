import { chat } from './client'
import { PARSE_TASK_PROMPT } from './prompts'
import { parseNaturalLanguage } from '@/utils/nlp'

interface ParsedResult {
  title: string
  dueDate: string | null
  dueTime: string | null
  priority: number
  projectName: string | null
  tagNames: string[]
  note: string | null
  startDate: string | null
  stage: string | null
  recurrence: { type: string; interval: number; days: string | null } | null
}

export async function aiParseTask(input: string, apiKey: string, fallbackToNLP = true): Promise<ParsedResult> {
  if (!apiKey) {
    return nlpFallback(input)
  }

  try {
    const today = new Date().toISOString().split('T')[0]
    const response = await chat(apiKey, PARSE_TASK_PROMPT(today), input, { jsonMode: true, maxTokens: 500 })
    const parsed = JSON.parse(response)
    return {
      title: parsed.title || input.trim(),
      dueDate: parsed.dueDate || null,
      dueTime: parsed.dueTime || null,
      priority: [3, 2, 1].includes(parsed.priority) ? parsed.priority : 0,
      projectName: parsed.projectName || null,
      tagNames: Array.isArray(parsed.tagNames) ? parsed.tagNames : [],
      note: parsed.note || null,
      startDate: parsed.startDate || null,
      stage: parsed.stage || null,
      recurrence: parsed.recurrence || null,
    }
  } catch {
    if (fallbackToNLP) return nlpFallback(input)
    return { title: input.trim(), dueDate: null, dueTime: null, priority: 0, projectName: null, tagNames: [], note: null, startDate: null, stage: null, recurrence: null }
  }
}

function nlpFallback(input: string): ParsedResult {
  const result = parseNaturalLanguage(input)
  const recurrence = result.recurrence
  return {
    title: result.title,
    dueDate: result.dueDate,
    dueTime: null,
    priority: result.priority,
    projectName: result.projectName,
    tagNames: [],
    note: null,
    startDate: null,
    stage: null,
    recurrence: recurrence ? {
      type: recurrence.recurringType || 'daily',
      interval: recurrence.recurringInterval || 1,
      days: recurrence.recurringDays,
    } : null,
  }
}
