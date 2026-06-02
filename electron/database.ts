import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import path from 'path'
import fs from 'fs'
import { app } from 'electron'

let db: SqlJsDatabase

function getDbPath(): string {
  return path.join(app.getPath('userData'), 'todolist.db')
}

// ── Backup ──────────────────────────────────────────────────────────

function backupDb(sourcePath: string, suffix: string): void {
  try {
    const backupPath = sourcePath + suffix
    fs.copyFileSync(sourcePath, backupPath)
  } catch (err) {
    console.error('[DB Backup] Failed to create backup:', err)
  }
}

function cleanupRotatingBackups(dbPath: string, pattern: string, keep: number): void {
  try {
    const dir = path.dirname(dbPath)
    const base = path.basename(dbPath)
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith(base + pattern))
      .map((f) => ({
        name: f,
        mtime: fs.statSync(path.join(dir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime)
    for (let i = keep; i < files.length; i++) {
      fs.unlinkSync(path.join(dir, files[i].name))
    }
  } catch (err) {
    console.error('[DB Backup] Cleanup failed:', err)
  }
}

let saveCount = 0

// ── Save ────────────────────────────────────────────────────────────

let saveTimeout: ReturnType<typeof setTimeout> | null = null

export function saveDb(): void {
  try {
    const data = db.export()
    const dbPath = getDbPath()
    fs.writeFileSync(dbPath, Buffer.from(data))

    saveCount++
    if (saveCount % 30 === 0) {
      backupDb(dbPath, '.auto.' + Math.floor(Date.now() / 60000))
      cleanupRotatingBackups(dbPath, '.auto.', 5)
    }
  } catch (err) {
    console.error('[DB Save] Failed:', err)
  }
}

function scheduleSave(): void {
  if (saveTimeout) clearTimeout(saveTimeout)
  saveTimeout = setTimeout(saveDb, 500)
}

export function flushSave(): void {
  if (saveTimeout) {
    clearTimeout(saveTimeout)
    saveTimeout = null
    saveDb()
  }
}

export function createManualBackup(): string {
  const dbPath = getDbPath()
  const timestamp = Date.now()
  backupDb(dbPath, '.manual-' + timestamp)
  return dbPath + '.manual-' + timestamp
}

// ── Migration System ────────────────────────────────────────────────

interface Migration {
  version: number
  up: string[]
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    up: [
      "ALTER TABLE tasks ADD COLUMN is_recurring BOOLEAN DEFAULT 0",
      "ALTER TABLE tasks ADD COLUMN recurring_type TEXT",
      "ALTER TABLE tasks ADD COLUMN recurring_interval INTEGER DEFAULT 1",
      "ALTER TABLE tasks ADD COLUMN recurring_days TEXT",
      "ALTER TABLE tasks ADD COLUMN stage TEXT",
      "ALTER TABLE tasks ADD COLUMN start_date TEXT",
      "ALTER TABLE projects ADD COLUMN parent_id TEXT",
    ],
  },
]

function runMigrations(): void {
  const currentVersion =
    db.exec("PRAGMA user_version")[0]?.values?.[0]?.[0] as number | undefined
  const userVersion = typeof currentVersion === 'number' ? currentVersion : 0

  const pending = MIGRATIONS.filter((m) => m.version > userVersion).sort(
    (a, b) => a.version - b.version,
  )

  for (const migration of pending) {
    try {
      db.run('BEGIN TRANSACTION')
      for (const sql of migration.up) {
        try {
          db.run(sql)
        } catch (colErr) {
          // Column may already exist from previous CREATE TABLE definitions
          const msg = colErr instanceof Error ? colErr.message : String(colErr)
          if (msg.includes('duplicate column')) {
            continue
          }
          throw colErr
        }
      }
      db.run(`PRAGMA user_version = ${migration.version}`)
      db.run('COMMIT')
    } catch (err) {
      try { db.run('ROLLBACK') } catch { /* rollback may fail if no transaction */ }
      console.error(`[DB Migration] Failed at version ${migration.version}:`, err)
      throw err
    }
  }
}

// ── Init ────────────────────────────────────────────────────────────

export async function initDatabase(): Promise<void> {
  const dbPath = getDbPath()
  const SQL = await initSqlJs()

  // Auto-backup on start
  if (fs.existsSync(dbPath)) {
    backupDb(dbPath, '.backup')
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
      parent_id TEXT,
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
      start_date TEXT,
      is_completed BOOLEAN DEFAULT 0,
      completed_at TEXT,
      project_id TEXT,
      parent_id TEXT,
      sort_order INTEGER DEFAULT 0,
      stage TEXT,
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

  db.run(`
    CREATE TABLE IF NOT EXISTS time_logs (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      description TEXT NOT NULL,
      start_hour INTEGER,
      end_hour INTEGER,
      duration_minutes INTEGER,
      source TEXT DEFAULT 'manual',
      log_date TEXT DEFAULT (date('now')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS board_stages (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS smart_lists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      filters_json TEXT DEFAULT '{}',
      icon TEXT DEFAULT 'List',
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Run versioned migrations (replaces ad-hoc try/catch ALTER TABLEs)
  runMigrations()

  saveDb()

  // Ensure inbox exists
  const inbox = db.exec('SELECT id FROM projects WHERE is_inbox = 1')
  if (!inbox.length || !inbox[0].values.length) {
    db.run('INSERT INTO projects (id, name, color, is_inbox, sort_order) VALUES (?, ?, ?, 1, 0)', ['inbox', '收件箱', '#6366f1'])
    saveDb()
  }
}

// ── Query Helpers ───────────────────────────────────────────────────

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
  scheduleSave()
}

export { queryAll, queryOne, run }
