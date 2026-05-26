import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import path from 'path'
import fs from 'fs'
import { app } from 'electron'

let db: SqlJsDatabase
const DB_PATH: string = ''

function getDbPath(): string {
  return path.join(app.getPath('userData'), 'todolist.db')
}

function saveDb(): void {
  const data = db.export()
  fs.writeFileSync(getDbPath(), Buffer.from(data))
}

export async function initDatabase(): Promise<void> {
  const dbPath = getDbPath()
  const SQL = await initSqlJs()

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON')

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6366f1',
      sort_order INTEGER DEFAULT 0,
      is_inbox BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      note TEXT DEFAULT '',
      priority INTEGER DEFAULT 0,
      due_date TEXT,
      due_time TEXT,
      is_completed BOOLEAN DEFAULT 0,
      completed_at TEXT,
      project_id TEXT,
      parent_id TEXT,
      sort_order INTEGER DEFAULT 0,
      -- Recurring fields
      is_recurring BOOLEAN DEFAULT 0,
      recurring_type TEXT,
      recurring_interval INTEGER DEFAULT 1,
      recurring_days TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
      FOREIGN KEY (parent_id) REFERENCES tasks(id) ON DELETE CASCADE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#ef4444',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS task_tags (
      task_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      PRIMARY KEY (task_id, tag_id),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS pomodoro_sessions (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      duration_minutes INTEGER DEFAULT 25,
      completed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
    )
  `)

  saveDb()

  // Ensure inbox exists
  const inbox = db.exec('SELECT id FROM projects WHERE is_inbox = 1')
  if (!inbox.length || !inbox[0].values.length) {
    db.run('INSERT INTO projects (id, name, color, is_inbox, sort_order) VALUES (?, ?, ?, 1, 0)', ['inbox', '收件箱', '#6366f1'])
    saveDb()
  }
}

function queryAll(sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const rows: any[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

function queryOne(sql: string, params: any[] = []): any | null {
  const rows = queryAll(sql, params)
  return rows.length > 0 ? rows[0] : null
}

function run(sql: string, params: any[] = []): void {
  db.run(sql, params)
  saveDb()
}

export { queryAll, queryOne, run, saveDb }
