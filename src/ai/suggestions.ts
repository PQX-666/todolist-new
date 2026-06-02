import type { Task } from '@/types'

export interface Suggestion {
  id: string
  text: string
  command: string
  icon: 'sparkles' | 'calendar' | 'alert' | 'timer' | 'target'
  priority: 'high' | 'normal' | 'low'
}

export function generateSuggestions(
  tasks: Task[],
  currentHour: number,
  todayMinutes: number,
  pomodoroJustFinished: boolean
): Suggestion[] {
  const suggestions: Suggestion[] = []

  const pending = tasks.filter(t => !t.is_completed)
  const highPriority = pending.filter(t => t.priority === 3)
  const overdue = pending.filter(t => t.due_date && t.due_date < new Date().toISOString().split('T')[0])
  const dueToday = pending.filter(t => t.due_date === new Date().toISOString().split('T')[0])

  // Morning planning
  if (currentHour >= 7 && currentHour <= 10 && pending.length > 0) {
    suggestions.push({
      id: 'morning_plan',
      text: `早上好！今天有 ${pending.length} 个待办${highPriority.length > 0 ? `，其中 ${highPriority.length} 个高优` : ''}`,
      command: '帮我规划今天的工作',
      icon: 'calendar',
      priority: 'high',
    })
  }

  // Afternoon check-in
  if (currentHour >= 15 && currentHour <= 17 && highPriority.length > 0) {
    suggestions.push({
      id: 'afternoon_check',
      text: `下午了，还有 ${highPriority.length} 个高优任务未完成`,
      command: '把高优任务的截止日期改为明天',
      icon: 'alert',
      priority: 'high',
    })
  }

  // Overdue tasks
  if (overdue.length > 0) {
    suggestions.push({
      id: 'overdue',
      text: `${overdue.length} 个任务已过期，需要重新安排`,
      command: '把所有过期任务改为明天',
      icon: 'alert',
      priority: 'high',
    })
  }

  // Due today
  if (dueToday.length > 0 && currentHour >= 18) {
    suggestions.push({
      id: 'due_today',
      text: `还有 ${dueToday.length} 个任务今天到期`,
      command: '显示今天到期的任务',
      icon: 'target',
      priority: 'normal',
    })
  }

  // Pomodoro
  if (pomodoroJustFinished) {
    suggestions.push({
      id: 'pomodoro_done',
      text: '番茄钟完成！需要记录刚才的工作吗？',
      command: '记录25分钟专注时间',
      icon: 'timer',
      priority: 'high',
    })
  } else if (pending.length > 0 && currentHour >= 9 && currentHour <= 20) {
    suggestions.push({
      id: 'start_pomodoro',
      text: todayMinutes > 0 ? `今日已专注 ${todayMinutes} 分钟` : '准备开始专注工作',
      command: '开始一个25分钟的番茄钟',
      icon: 'timer',
      priority: 'normal',
    })
  }

  // Batch cleanup
  const completed = tasks.filter(t => t.is_completed)
  if (completed.length > 5) {
    suggestions.push({
      id: 'cleanup',
      text: `有 ${completed.length} 个已完成任务，需要清理吗？`,
      command: '删除所有已完成任务',
      icon: 'sparkles',
      priority: 'low',
    })
  }

  // Weekly report (Friday)
  const dayOfWeek = new Date().getDay()
  if (dayOfWeek === 5 && completed.length > 0) {
    suggestions.push({
      id: 'weekly_report',
      text: '周五了，需要生成本周工作报告吗？',
      command: '生成本周工作报告',
      icon: 'sparkles',
      priority: 'normal',
    })
  }

  return suggestions
}

export function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}
