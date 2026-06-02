import { describe, it, expect } from 'vitest'
import { parseNaturalLanguage } from '../nlp'

describe('parseNaturalLanguage', () => {
  it('extracts title from simple input', () => {
    const result = parseNaturalLanguage('买菜')
    expect(result.title).toBe('买菜')
  })

  it('extracts priority with !高', () => {
    const result = parseNaturalLanguage('买菜 !高')
    expect(result.title).toBe('买菜')
    expect(result.priority).toBe(3)
  })

  it('extracts priority with !中', () => {
    const result = parseNaturalLanguage('开会 !中')
    expect(result.priority).toBe(2)
  })

  it('extracts project with #name', () => {
    const result = parseNaturalLanguage('买菜 #生活')
    expect(result.title).toBe('买菜')
    expect(result.projectName).toBe('生活')
  })

  it('extracts due date for 今天', () => {
    const today = new Date().toISOString().split('T')[0]
    const result = parseNaturalLanguage('今天买菜')
    expect(result.dueDate).toBe(today)
    expect(result.title).toBe('买菜')
  })

  it('extracts due date for 明天', () => {
    const result = parseNaturalLanguage('明天开会')
    expect(result.dueDate).not.toBeNull()
    expect(result.title).toBe('开会')
  })

  it('handles empty input', () => {
    const result = parseNaturalLanguage('')
    expect(result.title).toBe('')
    expect(result.dueDate).toBeNull()
    expect(result.priority).toBe(0)
  })

  it('parses ISO date YYYY-MM-DD', () => {
    const result = parseNaturalLanguage('2025-12-25 圣诞')
    expect(result.dueDate).toBe('2025-12-25')
    expect(result.title).toBe('圣诞')
  })

  it('parses Chinese month-day format', () => {
    const result = parseNaturalLanguage('12月25日 圣诞')
    const year = new Date().getFullYear()
    expect(result.dueDate).toBe(`${year}-12-25`)
  })

  it('handles combined: project + priority + date', () => {
    const result = parseNaturalLanguage('明天买菜 !高 #生活')
    expect(result.projectName).toBe('生活')
    expect(result.priority).toBe(3)
    expect(result.dueDate).not.toBeNull()
    expect(result.title).toBe('买菜')
  })
})
