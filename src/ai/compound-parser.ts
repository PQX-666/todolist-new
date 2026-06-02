import { chat } from './client'
import { COMPOUND_PARSE_PROMPT } from './prompts'
import type { AIIntent } from './router'

export interface CompoundStep {
  intent: AIIntent
  params: Record<string, any>
  description: string
  refStep?: number
}

export interface CompoundPlan {
  steps: CompoundStep[]
  description: string
}

export async function parseCompoundCommand(
  input: string,
  apiKey: string
): Promise<CompoundPlan | null> {
  try {
    const raw = await chat(apiKey, COMPOUND_PARSE_PROMPT, input, {
      jsonMode: true,
      maxTokens: 1500,
      temperature: 0.2,
    })
    const parsed = JSON.parse(raw)
    const steps: CompoundStep[] = (parsed.steps || []).map((s: any) => ({
      intent: s.intent as AIIntent,
      params: s.params || {},
      description: s.description || '',
      refStep: typeof s.refStep === 'number' ? s.refStep : undefined,
    }))

    if (steps.length === 0) return null

    return {
      steps,
      description: parsed.description || '',
    }
  } catch {
    return null
  }
}

export function hasDestructiveAction(steps: CompoundStep[]): boolean {
  return steps.some(s =>
    s.intent === 'delete_tasks' ||
    s.intent === 'batch_update' ||
    (s.intent === 'manage_tags' && s.params?.action === 'delete') ||
    (s.intent === 'board_control' && s.params?.action === 'delete') ||
    (s.intent === 'manage_smartlist' && s.params?.action === 'delete')
  )
}

export function formatStepSummary(steps: CompoundStep[]): string {
  return steps.map((s, i) => `${i + 1}. ${s.description}`).join('\n')
}
