// lib/sync/sync-queue.ts
import { getDB } from '../sqlite/sqlite.service';
import { firebaseAuth } from '../firebase';

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export type ConflictStrategy = 'server_wins' | 'client_wins' | 'last_write_wins';

export interface SyncOperation {
  id:               string;
  operationType:    'CREATE' | 'UPDATE' | 'DELETE';
  endpoint:         string;
  payload:          object;
  conflictStrategy: ConflictStrategy;
}

// ── Enqueue ───────────────────────────────────────────────────────────────────
export function enqueue(op: SyncOperation): void {
  const db = getDB();
  db.runSync(
    `INSERT OR REPLACE INTO sync_queue
     (id, operation_type, endpoint, payload, conflict_strategy, retries, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [
      op.id,
      op.operationType,
      op.endpoint,
      JSON.stringify(op.payload),
      op.conflictStrategy,
      Date.now(),
    ]
  );
}

// ── Process Queue ─────────────────────────────────────────────────────────────
export async function processQueue(): Promise<{ processed: number; failed: number }> {
  const db   = getDB();
  const rows = db.getAllSync(
    'SELECT * FROM sync_queue ORDER BY created_at ASC LIMIT 20'
  ) as {
    id:                string;
    operation_type:    string;
    endpoint:          string;
    payload:           string;
    conflict_strategy: string;
    retries:           number;
  }[];

  let processed = 0;
  let failed    = 0;

  const currentUser = firebaseAuth.currentUser;
  if (!currentUser) return { processed: 0, failed: 0 };

  // token refresh timestamp to avoid re-fetching on every iteration
  let token = await currentUser.getIdToken();
  let tokenFetchedAt = Date.now();

  for (const row of rows) {
    try {
      // refresh token if older than 50 minutes (token expires in 60min)
      if (Date.now() - tokenFetchedAt > 50 * 60 * 1000) {
        token = await currentUser.getIdToken(true);
        tokenFetchedAt = Date.now();
      }

      const method =
        row.operation_type === 'CREATE' ? 'POST'   :
        row.operation_type === 'DELETE' ? 'DELETE' :
        'PATCH';

      const res = await fetch(`${API}${row.endpoint}`, {
        method,
        headers: {
          Authorization:  `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: method !== 'DELETE' ? row.payload : undefined,
      });

      if (res.ok) {
        db.runSync('DELETE FROM sync_queue WHERE id = ?', [row.id]);
        processed++;
      } else if (res.status >= 400 && res.status < 500) {
        // خطأ عميل — احذف من الطابور (لن يُحل بإعادة المحاولة)
        db.runSync('DELETE FROM sync_queue WHERE id = ?', [row.id]);
        failed++;
      } else {
        // خطأ خادم — زد عداد المحاولات
        db.runSync(
          'UPDATE sync_queue SET retries = retries + 1 WHERE id = ?',
          [row.id]
        );
        // احذف إذا تجاوز 5 محاولات
        db.runSync(
          'DELETE FROM sync_queue WHERE id = ? AND retries >= 5',
          [row.id]
        );
        failed++;
      }
    } catch {
      // لا يوجد اتصال — أوقف المعالجة
      break;
    }
  }

  return { processed, failed };
}

// ── Get Queue Count ───────────────────────────────────────────────────────────
export function getPendingCount(): number {
  const db  = getDB();
  const row = db.getFirstSync('SELECT COUNT(*) as count FROM sync_queue') as { count: number } | null;
  return row?.count ?? 0;
}
