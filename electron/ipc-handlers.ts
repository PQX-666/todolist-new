import { ipcMain, Notification } from 'electron'
import { queryAll, queryOne, run } from './database'
import { v4 as uuidv4 } from 'uuid'

export function registerIpcHandlers(): void {

  // ── Projects ──
  ipcMain.handle('projects:getAll', () => {
    return queryAll('SELECT * FROM projects ORDER BY sort_order ASC')
  })

  ipcMain.handle('projects:create', (_e, name: string, color: string) => {
    const id = uuidv4()
    const maxOrder = queryOne('SELECT MAX(sort_order) as max FROM projects')
    const sortOrder = (maxOrder?.max ?? -1) + 1
    run('INSERT INTO projects (id, name, color, sort_order) VALUES (?, ?, ?, ?)', [id, name, color, sortOrder])
    return queryOne('SELECT * FROM projects WHERE id = ?', [id])
  })

  ipcMain.handle('projects:update', (_e, id: string, data: Record<string, any>) => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    run(`UPDATE projects SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, id])
    return queryOne('SELECT * FROM projects WHERE id = ?', [id])
  })

  ipcMain.handle('projects:delete', (_e, id: string) => {
    run('DELETE FROM projects WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('projects:reorder', (_e, ids: string[]) => {
    ids.forEach((id, index) => run('UPDATE projects SET sort_order = ? WHERE id = ?', [index, id]))
    return true
  })

  // ── Tasks ──
  ipcMain.handle('tasks:getAll', () => {
    return queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.parent_id IS NULL ORDER BY t.sort_order ASC, t.created_at DESC
    `)
  })

  ipcMain.handle('tasks:getByProject', (_e, projectId: string) => {
    return queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.project_id = ? AND t.parent_id IS NULL ORDER BY t.sort_order ASC, t.created_at DESC
    `, [projectId])
  })

  ipcMain.handle('tasks:getByView', (_e, view: string) => {
    const today = new Date().toISOString().split('T')[0]
    let sql = `
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.parent_id IS NULL
    `
    const params: any[] = []
    if (view === 'today') {
      sql += ' AND t.due_date = ? AND t.is_completed = 0'
      params.push(today)
    } else if (view === 'planned') {
      sql += ' AND t.due_date IS NOT NULL AND t.is_completed = 0'
    } else if (view === 'completed') {
      sql += ' AND t.is_completed = 1'
    } else if (view === 'stats') {
      sql += ' AND 1=0' // return empty, stats handled separately
    } else {
      sql += ' AND t.is_completed = 0'
    }
    sql += ' ORDER BY t.sort_order ASC, t.created_at DESC'
    return queryAll(sql, params)
  })

  ipcMain.handle('tasks:getSubtasks', (_e, parentId: string) => {
    return queryAll('SELECT * FROM tasks WHERE parent_id = ? ORDER BY sort_order ASC', [parentId])
  })

  ipcMain.handle('tasks:create', (_e, data: Record<string, any>) => {
    const id = uuidv4()
    const maxOrder = queryOne(
      'SELECT MAX(sort_order) as max FROM tasks WHERE project_id IS ? AND parent_id IS ?',
      [data.project_id || null, data.parent_id || null]
    )
    const sortOrder = (maxOrder?.max ?? -1) + 1

    run(`
      INSERT INTO tasks (id, title, note, priority, due_date, due_time, project_id, parent_id, sort_order, is_recurring, recurring_type, recurring_interval, recurring_days)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, data.title || '', data.note || '', data.priority || 0,
      data.due_date || null, data.due_time || null,
      data.project_id || null, data.parent_id || null, sortOrder,
      data.is_recurring || 0, data.recurring_type || null,
      data.recurring_interval || 1, data.recurring_days || null,
    ])
    return queryOne(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE t.id = ?
    `, [id])
  })

  ipcMain.handle('tasks:update', (_e, id: string, data: Record<string, any>) => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    run(`UPDATE tasks SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, id])
    return queryOne(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE t.id = ?
    `, [id])
  })

  ipcMain.handle('tasks:toggleComplete', (_e, id: string) => {
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [id]) as any
    if (!task) return null
    const completed = task.is_completed ? 0 : 1
    const completedAt = completed ? new Date().toISOString() : null
    run('UPDATE tasks SET is_completed = ?, completed_at = ?, updated_at = datetime(\'now\') WHERE id = ?', [completed, completedAt, id])

    // Handle recurring: generate next instance
    if (completed && task.is_recurring && task.recurring_type) {
      const nextDate = getNextRecurringDate(task.due_date || new Date().toISOString().split('T')[0], task.recurring_type, task.recurring_interval, task.recurring_days)
      const newId = uuidv4()
      run(`
        INSERT INTO tasks (id, title, note, priority, due_date, due_time, project_id, parent_id, sort_order, is_recurring, recurring_type, recurring_interval, recurring_days)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        newId, task.title, task.note, task.priority,
        nextDate, task.due_time, task.project_id, null, task.sort_order,
        task.is_recurring, task.recurring_type, task.recurring_interval, task.recurring_days,
      ])
    }

    return queryOne(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE t.id = ?
    `, [id])
  })

  ipcMain.handle('tasks:delete', (_e, id: string) => {
    run('DELETE FROM tasks WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('tasks:reorder', (_e, ids: string[]) => {
    ids.forEach((id, index) => run('UPDATE tasks SET sort_order = ? WHERE id = ?', [index, id]))
    return true
  })

  ipcMain.handle('tasks:search', (_e, query: string) => {
    return queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE (t.title LIKE ? OR t.note LIKE ?) AND t.parent_id IS NULL
      ORDER BY t.created_at DESC
    `, [`%${query}%`, `%${query}%`])
  })

  // ── Tags ──
  ipcMain.handle('tags:getAll', () => {
    return queryAll('SELECT * FROM tags ORDER BY name ASC')
  })

  ipcMain.handle('tags:create', (_e, name: string, color: string) => {
    const id = uuidv4()
    run('INSERT INTO tags (id, name, color) VALUES (?, ?, ?)', [id, name, color])
    return queryOne('SELECT * FROM tags WHERE id = ?', [id])
  })

  ipcMain.handle('tags:delete', (_e, id: string) => {
    run('DELETE FROM tags WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('tags:getForTask', (_e, taskId: string) => {
    return queryAll('SELECT t.* FROM tags t JOIN task_tags tt ON t.id = tt.tag_id WHERE tt.task_id = ?', [taskId])
  })

  ipcMain.handle('tags:setForTask', (_e, taskId: string, tagIds: string[]) => {
    run('DELETE FROM task_tags WHERE task_id = ?', [taskId])
    for (const tagId of tagIds) {
      run('INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)', [taskId, tagId])
    }
    return true
  })

  ipcMain.handle('tags:getAllWithTaskCount', () => {
    return queryAll(`
      SELECT t.*, COUNT(tt.task_id) as task_count
      FROM tags t LEFT JOIN task_tags tt ON t.id = tt.tag_id GROUP BY t.id ORDER BY t.name ASC
    `)
  })

  // ── Filter ──
  ipcMain.handle('tasks:filter', (_e, filters: Record<string, any>) => {
    let sql = `
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
    `
    const conditions: string[] = ['t.parent_id IS NULL']
    const params: any[] = []

    if (filters.priority !== undefined && filters.priority !== null) {
      conditions.push('t.priority = ?'); params.push(filters.priority)
    }
    if (filters.project_id) {
      conditions.push('t.project_id = ?'); params.push(filters.project_id)
    }
    if (filters.tag_id) {
      conditions.push('t.id IN (SELECT task_id FROM task_tags WHERE tag_id = ?)'); params.push(filters.tag_id)
    }
    if (filters.has_date) {
      conditions.push('t.due_date IS NOT NULL')
    }
    sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY t.sort_order ASC, t.created_at DESC'
    return queryAll(sql, params)
  })

  // ── Stats ──
  ipcMain.handle('tasks:getStats', () => {
    const today = new Date().toISOString().split('T')[0]
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]

    const todayCompleted = (queryOne(
      "SELECT COUNT(*) as count FROM tasks WHERE date(completed_at) = ? AND parent_id IS NULL", [today]
    ) as any)?.count || 0

    const weekCompleted = (queryOne(
      "SELECT COUNT(*) as count FROM tasks WHERE date(completed_at) >= ? AND parent_id IS NULL", [weekAgo]
    ) as any)?.count || 0

    const totalCompleted = (queryOne(
      "SELECT COUNT(*) as count FROM tasks WHERE is_completed = 1 AND parent_id IS NULL"
    ) as any)?.count || 0

    const totalTasks = (queryOne(
      "SELECT COUNT(*) as count FROM tasks WHERE parent_id IS NULL"
    ) as any)?.count || 0

    const completionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0

    // Daily stats (last 14 days)
    const dailyStats = queryAll(`
      SELECT date(completed_at) as date, COUNT(*) as count
      FROM tasks WHERE completed_at IS NOT NULL AND parent_id IS NULL
      AND date(completed_at) >= date('now', '-13 days')
      GROUP BY date(completed_at) ORDER BY date ASC
    `)

    // Fill missing days
    const filledStats: { date: string; count: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0]
      const found = dailyStats.find((s: any) => s.date === d)
      filledStats.push({ date: d, count: found ? (found as any).count : 0 })
    }

    const projectStats = queryAll(`
      SELECT p.name, p.color, COUNT(t.id) as count
      FROM tasks t JOIN projects p ON t.project_id = p.id
      WHERE t.is_completed = 1 AND t.parent_id IS NULL
      GROUP BY p.id ORDER BY count DESC LIMIT 5
    `)

    return {
      todayCompleted, weekCompleted, totalCompleted, totalTasks, completionRate,
      dailyStats: filledStats,
      projectStats,
    }
  })

  // ── Pomodoro ──
  ipcMain.handle('pomodoro:getSessions', (_e, date?: string) => {
    const d = date || new Date().toISOString().split('T')[0]
    return queryAll("SELECT * FROM pomodoro_sessions WHERE date(completed_at) = ?", [d])
  })

  ipcMain.handle('pomodoro:addSession', (_e, taskId: string | null, durationMinutes: number) => {
    const id = uuidv4()
    run('INSERT INTO pomodoro_sessions (id, task_id, duration_minutes) VALUES (?, ?, ?)', [id, taskId, durationMinutes])
    return queryOne('SELECT * FROM pomodoro_sessions WHERE id = ?', [id])
  })

  ipcMain.handle('pomodoro:getTodayMinutes', () => {
    const today = new Date().toISOString().split('T')[0]
    const total = queryOne("SELECT COALESCE(SUM(duration_minutes), 0) as total FROM pomodoro_sessions WHERE date(completed_at) = ?", [today]) as any
    return total?.total || 0
  })
}

// ── Recurring date helper ──
function getNextRecurringDate(currentDate: string, type: string, interval: number, days: string | null): string {
  const d = new Date(currentDate)

  switch (type) {
    case 'daily':
      d.setDate(d.getDate() + interval)
      break
    case 'weekly': {
      const dayList = days ? JSON.parse(days) : [d.getDay()]
      const today = d.getDay()
      const next = dayList.find((n: number) => n > today)
      if (next !== undefined) {
        d.setDate(d.getDate() + (next - today))
      } else {
        d.setDate(d.getDate() + (7 - today + dayList[0]))
      }
      break
    }
    case 'monthly':
      d.setMonth(d.getMonth() + interval)
      break
    case 'weekdays':
      // Move to next weekday
      d.setDate(d.getDate() + 1)
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1)
      break
  }
  return d.toISOString().split('T')[0]
}
