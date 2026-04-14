// lib/sqlite/sqlite.service.ts
import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;
let _initialized = false;

export function getDB(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('kokab.db');
  }
  if (!_initialized) {
    // auto-init on first access to avoid silent failures
    _initTables(_db);
    _initialized = true;
  }
  return _db;
}

/**
 * ينشئ الجداول الأساسية. يُستدعى تلقائياً عند أول استدعاء لـ getDB().
 */
function _initTables(db: SQLite.SQLiteDatabase): void {

  // جدول Sync Queue — للعمليات المعلقة حين لا يوجد إنترنت
  db.execSync(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      id                TEXT PRIMARY KEY,
      operation_type    TEXT NOT NULL,
      endpoint          TEXT NOT NULL,
      payload           TEXT NOT NULL,
      conflict_strategy TEXT DEFAULT 'last_write_wins',
      retries           INTEGER DEFAULT 0,
      created_at        INTEGER NOT NULL
    );
  `);

  // جدول كاش المهام — للعمل أوفلاين
  db.execSync(`
    CREATE TABLE IF NOT EXISTS tasks_cache (
      id         TEXT PRIMARY KEY,
      data       TEXT NOT NULL,
      synced     INTEGER DEFAULT 0,
      updated_at INTEGER NOT NULL
    );
  `);

  // جدول كاش الإشعارات — للحفاظ عليها محلياً
  db.execSync(`
    CREATE TABLE IF NOT EXISTS notifications_cache (
      id         TEXT PRIMARY KEY,
      data       TEXT NOT NULL,
      read       INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);
}

/** عام — للاستخدام من _layout.tsx إن أُريد استدعاء صريح */
export function initDB(): void {
  getDB(); // يُشغّل _initTables تلقائياً عند أول استدعاء
}

// ── Tasks Cache ────────────────────────────────────────────────────────────────

export function cacheTask(task: object & { id: string }): void {
  const db = getDB();
  db.runSync(
    `INSERT OR REPLACE INTO tasks_cache (id, data, synced, updated_at)
     VALUES (?, ?, 0, ?)`,
    [task.id, JSON.stringify(task), Date.now()]
  );
}

export function getCachedTasks(): unknown[] {
  const db   = getDB();
  const rows = db.getAllSync('SELECT data FROM tasks_cache ORDER BY updated_at DESC') as { data: string }[];
  return rows.map((r) => JSON.parse(r.data));
}

export function deleteCachedTask(id: string): void {
  getDB().runSync('DELETE FROM tasks_cache WHERE id = ?', [id]);
}

// ── Notifications Cache ────────────────────────────────────────────────────────

export function cacheNotification(notif: object & { id: string; createdAt: number }): void {
  const db = getDB();
  db.runSync(
    `INSERT OR IGNORE INTO notifications_cache (id, data, read, created_at)
     VALUES (?, ?, 0, ?)`,
    [notif.id, JSON.stringify(notif), notif.createdAt]
  );
}

export function getCachedNotifications(): unknown[] {
  const db   = getDB();
  const rows = db.getAllSync(
    'SELECT data FROM notifications_cache ORDER BY created_at DESC LIMIT 100'
  ) as { data: string }[];
  return rows.map((r) => JSON.parse(r.data));
}
