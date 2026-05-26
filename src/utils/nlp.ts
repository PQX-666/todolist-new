import { format, addDays, startOfWeek, addWeeks, addMonths } from 'date-fns'

interface ParsedTask {
  title: string
  dueDate: string | null
  priority: number
  projectName: string | null
}

const priorityMap: Record<string, number> = {
  '!高': 3, '!high': 3, '!h': 3, '!急': 3,
  '!中': 2, '!medium': 2, '!m': 2,
  '!低': 1, '!low': 1, '!l': 1,
}

const quickDateMap: Record<string, () => string> = {
  '今天': () => format(new Date(), 'yyyy-MM-dd'),
  '明天': () => format(addDays(new Date(), 1), 'yyyy-MM-dd'),
  '后天': () => format(addDays(new Date(), 2), 'yyyy-MM-dd'),
  '大后天': () => format(addDays(new Date(), 3), 'yyyy-MM-dd'),
  '周末': () => format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 6), 'yyyy-MM-dd'),
  '下周': () => format(addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), 1), 'yyyy-MM-dd'),
  '下个月': () => format(addMonths(new Date(), 1), 'yyyy-MM-dd'),
}

// Parse weekday names
const weekDays: Record<string, number> = {
  '周一': 1, '星期一': 1, '周二': 2, '星期二': 2,
  '周三': 3, '星期三': 3, '周四': 4, '星期四': 4,
  '周五': 5, '星期五': 5, '周六': 6, '星期六': 6,
  '周日': 0, '星期天': 0, '周天': 0,
}

export function parseNaturalLanguage(input: string): ParsedTask {
  let title = input.trim()
  let dueDate: string | null = null
  let priority = 0
  let projectName: string | null = null

  // Extract project: #projectName
  const projectMatch = title.match(/#(\S+)/)
  if (projectMatch) {
    projectName = projectMatch[1]
    title = title.replace(projectMatch[0], '').trim()
  }

  // Extract priority: !高 !中 !低
  for (const [key, val] of Object.entries(priorityMap)) {
    const match = title.match(new RegExp(`\\${key}\\b`, 'i'))
    if (match) {
      priority = val
      title = title.replace(match[0], '').trim()
      break
    }
  }

  // Extract date: 今天/明天/周五 etc.
  for (const [key, fn] of Object.entries(quickDateMap)) {
    if (title.includes(key)) {
      dueDate = fn()
      title = title.replace(key, '').trim()
      break
    }
  }

  // Extract weekday: 周一~周日 (find next occurrence)
  if (!dueDate) {
    for (const [name, targetDay] of Object.entries(weekDays)) {
      if (title.includes(name)) {
        const today = new Date()
        const currentDay = today.getDay()
        let diff = targetDay - currentDay
        if (diff <= 0) diff += 7
        dueDate = format(addDays(today, diff), 'yyyy-MM-dd')
        title = title.replace(name, '').trim()
        break
      }
    }
  }

  // Extract ISO date: 2024-12-25
  if (!dueDate) {
    const dateMatch = title.match(/(\d{4}-\d{2}-\d{2})/)
    if (dateMatch) {
      dueDate = dateMatch[1]
      title = title.replace(dateMatch[0], '').trim()
    }
  }

  // Extract month-day: 12月25日 or 12.25
  if (!dueDate) {
    const mdMatch = title.match(/(\d{1,2})月(\d{1,2})[日号]/)
    if (mdMatch) {
      const year = new Date().getFullYear()
      dueDate = format(new Date(year, parseInt(mdMatch[1]) - 1, parseInt(mdMatch[2])), 'yyyy-MM-dd')
      title = title.replace(mdMatch[0], '').trim()
    }
  }

  // Clean up
  title = title.replace(/\s+/g, ' ').trim()

  return { title, dueDate, priority, projectName }
}
