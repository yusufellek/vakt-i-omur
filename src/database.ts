import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('vakt-i-omur.db');

export function initDatabase(): void {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS schedule_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      start_time TEXT NOT NULL,
      recurrence TEXT NOT NULL,
      days_of_week TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS completed_dhikrs (
      id TEXT PRIMARY KEY,
      dhikr_id TEXT NOT NULL,
      completed_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS calendar_plans (
      id TEXT PRIMARY KEY,
      date TEXT,
      start_time TEXT NOT NULL,
      dhikr_id TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      recurrence TEXT NOT NULL DEFAULT 'none',
      weekday INTEGER,
      created_at INTEGER NOT NULL
    );
  `);
  migrateToPlanSystem();
}

function migrateToPlanSystem(): void {
  const existing = db.getAllSync<{ id: string }>('SELECT id FROM schedule_items LIMIT 1');
  if (existing.length === 0) return;

  const plans = db.getAllSync<{ count: number }>('SELECT COUNT(*) as count FROM calendar_plans');
  if (plans[0].count > 0) return;

  const items = db.getAllSync<{
    id: string; title: string; category: string; start_time: string;
  }>('SELECT id, title, category, start_time FROM schedule_items');

  for (const item of items) {
    db.runSync(
      'INSERT OR IGNORE INTO calendar_plans (id, date, start_time, dhikr_id, category, title, recurrence, weekday, created_at) VALUES (?, NULL, ?, ?, ?, ?, ?, NULL, ?)',
      [item.id, item.start_time, item.id, item.category, item.title, 'daily', Date.now()]
    );
  }
}

// Re-exports for backward compatibility — new code imports from repositories directly
export { getScheduleItems, insertScheduleItem, updateScheduleItem, deleteScheduleItem, insertDefaultSchedules } from './repositories/scheduleRepository';
export { recordCompletedDhikr, getCompletedDhikrsToday, getCompletedDhikrsTotal } from './repositories/dhikrRepository';
