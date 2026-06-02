import { ipcMain } from 'electron'
import { queryAll, queryOne, run, createManualBackup } from './database'
import { v4 as uuidv4 } from 'uuid'

export function registerIpcHandlers(): void {

  // ── Projects ──
  ipcMain.handle('projects:getAll', () => {
    return queryAll('SELECT * FROM projects ORDER BY sort_order ASC')
  })

  ipcMain.handle('projects:create', (_e, name: string, color: string, parentId?: string | null) => {
    const id = uuidv4()
    const maxOrder = queryOne('SELECT MAX(sort_order) as max FROM projects')
    const sortOrder = (maxOrder?.max ?? -1) + 1
    run('INSERT INTO projects (id, name, color, sort_order, parent_id) VALUES (?, ?, ?, ?, ?)', [id, name, color, sortOrder, parentId || null])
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
      sql += ' AND (t.due_date = ? OR (t.start_date <= ? AND t.start_date IS NOT NULL)) AND t.is_completed = 0'
      params.push(today, today)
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

    // Auto-assign stage to first stage if project has board stages and no stage specified
    let stage = data.stage || null
    if (!stage && data.project_id && !data.parent_id) {
      const firstStage = queryOne('SELECT * FROM board_stages WHERE project_id = ? ORDER BY sort_order ASC LIMIT 1', [data.project_id]) as any
      if (firstStage) stage = firstStage.name
    }

    run(`
      INSERT INTO tasks (id, title, note, priority, due_date, due_time, start_date, project_id, parent_id, sort_order, stage, is_recurring, recurring_type, recurring_interval, recurring_days)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, data.title || '', data.note || '', data.priority || 0,
      data.due_date || null, data.due_time || null, data.start_date || null,
      data.project_id || null, data.parent_id || null, sortOrder, stage,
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

    // Handle stage on toggle: completing → last stage, uncompleting → first stage
    let newStage = task.stage || null
    if (task.project_id && !task.parent_id) {
      const stages = queryAll('SELECT * FROM board_stages WHERE project_id = ? ORDER BY sort_order ASC', [task.project_id])
      if (stages.length > 0) {
        if (completed) {
          const lastStage = stages[stages.length - 1] as any
          newStage = lastStage.name
        } else {
          const firstStage = stages[0] as any
          newStage = firstStage.name
        }
      }
    }

    run('UPDATE tasks SET is_completed = ?, completed_at = ?, stage = ?, updated_at = datetime(\'now\') WHERE id = ?', [completed, completedAt, newStage, id])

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

  ipcMain.handle('tasks:batchUpdate', (_e, ids: string[], data: Record<string, any>) => {
    if (!ids.length) return true
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    const placeholders = ids.map(() => '?').join(',')
    run(`UPDATE tasks SET ${fields}, updated_at = datetime('now') WHERE id IN (${placeholders})`, [...values, ...ids])
    return true
  })

  ipcMain.handle('tasks:batchDelete', (_e, ids: string[]) => {
    if (!ids.length) return true
    const placeholders = ids.map(() => '?').join(',')
    run(`DELETE FROM tasks WHERE id IN (${placeholders})`, ids)
    return true
  })

  ipcMain.handle('tasks:reorder', (_e, ids: string[]) => {
    ids.forEach((id, index) => run('UPDATE tasks SET sort_order = ? WHERE id = ?', [index, id]))
    return true
  })

  ipcMain.handle('tasks:getByDateRange', (_e, from: string, to: string) => {
    return queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.due_date >= ? AND t.due_date <= ? AND t.parent_id IS NULL AND t.is_completed = 0
      ORDER BY t.due_date ASC, t.priority DESC, t.sort_order ASC
    `, [from, to])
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

  ipcMain.handle('tags:update', (_e, id: string, data: Record<string, any>) => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    run(`UPDATE tags SET ${fields} WHERE id = ?`, [...values, id])
    return queryOne('SELECT * FROM tags WHERE id = ?', [id])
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

  // ── Board Stages ──
  ipcMain.handle('board:getStages', (_e, projectId: string) => {
    let stages = queryAll('SELECT * FROM board_stages WHERE project_id = ? ORDER BY sort_order ASC', [projectId])
    if (stages.length === 0 && projectId) {
      // Create default stages for this project
      const names = ['待开始', '进行中', '已完成']
      for (let i = 0; i < names.length; i++) {
        const sid = uuidv4()
        run('INSERT INTO board_stages (id, project_id, name, sort_order) VALUES (?, ?, ?, ?)', [sid, projectId, names[i], i])
      }
      stages = queryAll('SELECT * FROM board_stages WHERE project_id = ? ORDER BY sort_order ASC', [projectId])
    }
    // Attach task count to each stage
    return stages.map((s: any) => {
      const stageName = s.name
      const lastStage = stages[stages.length - 1] as any
      const count = queryOne(
        'SELECT COUNT(*) as count FROM tasks WHERE project_id = ? AND stage = ? AND parent_id IS NULL AND is_completed = 0',
        [projectId, stageName]
      ) as any
      // For the last (completion) stage, count completed tasks
      if (stageName === lastStage.name) {
        const doneCount = queryOne(
          'SELECT COUNT(*) as count FROM tasks WHERE project_id = ? AND parent_id IS NULL AND is_completed = 1',
          [projectId]
        ) as any
        return { ...s, task_count: doneCount.count || 0 }
      }
      return { ...s, task_count: count?.count || 0 }
    })
  })

  ipcMain.handle('board:getTasksByStage', (_e, projectId: string, stage: string) => {
    const isLastStage = queryOne(
      'SELECT id FROM board_stages WHERE project_id = ? ORDER BY sort_order DESC LIMIT 1',
      [projectId]
    ) as any
    const lastStageName = isLastStage?.name || '已完成'
    if (stage === lastStageName) {
      return queryAll(`
        SELECT t.*, p.name as project_name, p.color as project_color
        FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
        WHERE t.project_id = ? AND t.parent_id IS NULL AND t.is_completed = 1
        ORDER BY t.sort_order ASC, t.created_at DESC
      `, [projectId])
    }
    return queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.project_id = ? AND t.stage = ? AND t.parent_id IS NULL AND t.is_completed = 0
      ORDER BY t.sort_order ASC, t.created_at DESC
    `, [projectId, stage])
  })

  ipcMain.handle('board:moveTask', (_e, taskId: string, toStage: string) => {
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [taskId]) as any
    if (!task) return null
    // Check if destination is the last (completion) stage
    const stages = queryAll('SELECT * FROM board_stages WHERE project_id = ? ORDER BY sort_order ASC', [task.project_id])
    const lastStage = stages[stages.length - 1] as any
    const isCompletionStage = lastStage && toStage === lastStage.name
    if (isCompletionStage) {
      run("UPDATE tasks SET stage = ?, is_completed = 1, completed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?", [toStage, taskId])
    } else {
      run("UPDATE tasks SET stage = ?, is_completed = 0, completed_at = NULL, updated_at = datetime('now') WHERE id = ?", [toStage, taskId])
    }
    return queryOne(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE t.id = ?
    `, [taskId])
  })

  ipcMain.handle('board:createStage', (_e, projectId: string, name: string) => {
    const maxOrder = queryOne('SELECT MAX(sort_order) as max FROM board_stages WHERE project_id = ?', [projectId]) as any
    const sortOrder = (maxOrder?.max ?? -1) + 1
    const id = uuidv4()
    run('INSERT INTO board_stages (id, project_id, name, sort_order) VALUES (?, ?, ?, ?)', [id, projectId, name, sortOrder])
    return queryOne('SELECT * FROM board_stages WHERE id = ?', [id])
  })

  ipcMain.handle('board:updateStage', (_e, id: string, name: string) => {
    run('UPDATE board_stages SET name = ? WHERE id = ?', [name, id])
    return queryOne('SELECT * FROM board_stages WHERE id = ?', [id])
  })

  ipcMain.handle('board:deleteStage', (_e, id: string, projectId: string) => {
    const stage = queryOne('SELECT * FROM board_stages WHERE id = ?', [id]) as any
    if (!stage) return false
    // Move tasks in this stage to first stage (or unstage)
    const firstStage = queryOne('SELECT * FROM board_stages WHERE project_id = ? AND id != ? ORDER BY sort_order ASC LIMIT 1', [projectId, id]) as any
    if (firstStage) {
      run('UPDATE tasks SET stage = ? WHERE stage = ? AND project_id = ?', [firstStage.name, stage.name, projectId])
    } else {
      run('UPDATE tasks SET stage = NULL WHERE stage = ? AND project_id = ?', [stage.name, projectId])
    }
    run('DELETE FROM board_stages WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('board:reorderStages', (_e, ids: string[]) => {
    ids.forEach((id, index) => run('UPDATE board_stages SET sort_order = ? WHERE id = ?', [index, id]))
    return true
  })

  // ── Smart Lists ──
  ipcMain.handle('smartlists:getAll', () => {
    return queryAll('SELECT * FROM smart_lists ORDER BY sort_order ASC')
  })

  ipcMain.handle('smartlists:create', (_e, name: string, filtersJson: string, icon: string) => {
    const id = uuidv4()
    const maxOrder = queryOne('SELECT MAX(sort_order) as max FROM smart_lists')
    const sortOrder = (maxOrder?.max ?? -1) + 1
    run('INSERT INTO smart_lists (id, name, filters_json, icon, sort_order) VALUES (?, ?, ?, ?, ?)', [id, name, filtersJson, icon, sortOrder])
    return queryOne('SELECT * FROM smart_lists WHERE id = ?', [id])
  })

  ipcMain.handle('smartlists:update', (_e, id: string, data: Record<string, any>) => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    run(`UPDATE smart_lists SET ${fields} WHERE id = ?`, [...values, id])
    return queryOne('SELECT * FROM smart_lists WHERE id = ?', [id])
  })

  ipcMain.handle('smartlists:delete', (_e, id: string) => {
    run('DELETE FROM smart_lists WHERE id = ?', [id])
    return true
  })

  ipcMain.handle('smartlists:reorder', (_e, ids: string[]) => {
    ids.forEach((id, index) => run('UPDATE smart_lists SET sort_order = ? WHERE id = ?', [index, id]))
    return true
  })

  // ── Import / Export ──
  ipcMain.handle('data:export', () => {
    const projects = queryAll('SELECT * FROM projects')
    const tasks = queryAll(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
    `)
    const tags = queryAll('SELECT * FROM tags')
    const taskTags = queryAll('SELECT * FROM task_tags')
    const pomodoro = queryAll('SELECT * FROM pomodoro_sessions')
    const timeLogs = queryAll('SELECT * FROM time_logs')
    const boardStages = queryAll('SELECT * FROM board_stages')
    const smartLists = queryAll('SELECT * FROM smart_lists')
    return JSON.stringify({ projects, tasks, tags, taskTags, pomodoro, timeLogs, boardStages, smartLists }, null, 2)
  })

  ipcMain.handle('data:import', (_e, jsonStr: string) => {
    try {
      const data = JSON.parse(jsonStr)
      // Delete all existing data
      run('DELETE FROM task_tags')
      run('DELETE FROM tags')
      run('DELETE FROM time_logs')
      run('DELETE FROM pomodoro_sessions')
      run('DELETE FROM board_stages')
      run('DELETE FROM smart_lists')
      run('DELETE FROM tasks')
      run('DELETE FROM projects')

      // Re-insert
      if (data.projects) for (const p of data.projects) {
        run('INSERT OR REPLACE INTO projects (id, name, color, parent_id, sort_order, is_inbox, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
          [p.id, p.name, p.color, p.parent_id || null, p.sort_order || 0, p.is_inbox || 0, p.created_at, p.updated_at])
      }
      if (data.tasks) for (const t of data.tasks) {
        run('INSERT OR REPLACE INTO tasks (id, title, note, priority, due_date, due_time, start_date, is_completed, completed_at, project_id, parent_id, sort_order, stage, is_recurring, recurring_type, recurring_interval, recurring_days, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [t.id, t.title, t.note, t.priority, t.due_date, t.due_time, t.start_date || null, t.is_completed, t.completed_at, t.project_id, t.parent_id, t.sort_order, t.stage || null, t.is_recurring || 0, t.recurring_type, t.recurring_interval || 1, t.recurring_days, t.created_at, t.updated_at])
      }
      if (data.tags) for (const t of data.tags) {
        run('INSERT OR REPLACE INTO tags (id, name, color, created_at) VALUES (?,?,?,?)',
          [t.id, t.name, t.color, t.created_at || new Date().toISOString()])
      }
      if (data.taskTags) for (const tt of data.taskTags) {
        try { run('INSERT OR REPLACE INTO task_tags (task_id, tag_id) VALUES (?,?)', [tt.task_id, tt.tag_id]) } catch { /* ignore FK errors */ }
      }
      if (data.pomodoro) for (const s of data.pomodoro) {
        try { run('INSERT OR REPLACE INTO pomodoro_sessions (id, task_id, duration_minutes, completed_at) VALUES (?,?,?,?)',
          [s.id, s.task_id, s.duration_minutes, s.completed_at]) } catch { /* ignore */ }
      }
      if (data.timeLogs) for (const l of data.timeLogs) {
        try { run('INSERT OR REPLACE INTO time_logs (id, task_id, description, start_hour, end_hour, duration_minutes, source, log_date, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
          [l.id, l.task_id, l.description, l.start_hour, l.end_hour, l.duration_minutes, l.source, l.log_date, l.created_at]) } catch { /* ignore */ }
      }
      if (data.boardStages) for (const s of data.boardStages) {
        try { run('INSERT OR REPLACE INTO board_stages (id, project_id, name, sort_order, created_at) VALUES (?,?,?,?,?)',
          [s.id, s.project_id, s.name, s.sort_order, s.created_at]) } catch { /* ignore */ }
      }
      if (data.smartLists) for (const s of data.smartLists) {
        try { run('INSERT OR REPLACE INTO smart_lists (id, name, filters_json, icon, sort_order, created_at) VALUES (?,?,?,?,?,?)',
          [s.id, s.name, s.filters_json, s.icon, s.sort_order, s.created_at]) } catch { /* ignore */ }
      }
      return true
    } catch (err: any) {
      return false
    }
  })

  ipcMain.handle('data:createBackup', () => {
    return createManualBackup()
  })

  // ── Time Log ──
  ipcMain.handle('timelog:getByDate', (_e, date: string) => {
    return queryAll(`
      SELECT tl.*, t.title as task_title, p.color as project_color
      FROM time_logs tl
      LEFT JOIN tasks t ON tl.task_id = t.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE tl.log_date = ?
      ORDER BY tl.start_hour ASC, tl.created_at DESC
    `, [date])
  })

  ipcMain.handle('timelog:create', (_e, data: Record<string, any>) => {
    const id = uuidv4()
    run(`
      INSERT INTO time_logs (id, task_id, description, start_hour, end_hour, duration_minutes, source, log_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, data.task_id || null, data.description || '',
      data.start_hour ?? null, data.end_hour ?? null,
      data.duration_minutes ?? null, data.source || 'manual',
      data.log_date || new Date().toISOString().split('T')[0],
    ])
    return queryOne(`
      SELECT tl.*, t.title as task_title, p.color as project_color
      FROM time_logs tl
      LEFT JOIN tasks t ON tl.task_id = t.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE tl.id = ?
    `, [id])
  })

  ipcMain.handle('timelog:update', (_e, id: string, data: Record<string, any>) => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ')
    const values = Object.values(data)
    run(`UPDATE time_logs SET ${fields} WHERE id = ?`, [...values, id])
    return queryOne(`
      SELECT tl.*, t.title as task_title, p.color as project_color
      FROM time_logs tl
      LEFT JOIN tasks t ON tl.task_id = t.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE tl.id = ?
    `, [id])
  })

  ipcMain.handle('timelog:delete', (_e, id: string) => {
    run('DELETE FROM time_logs WHERE id = ?', [id])
    return true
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
