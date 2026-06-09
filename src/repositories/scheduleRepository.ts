import * as SQLite from 'expo-sqlite';
import { ScheduleItem } from '../types';
import { DEFAULT_SCHEDULES } from '../constants/defaultSchedules';

const db = SQLite.openDatabaseSync('vakt-i-omur.db');

export function getScheduleItems(): ScheduleItem[] {
  const rows = db.getAllSync<any>('SELECT * FROM schedule_items ORDER BY start_time ASC');
  return rows.map((row) => ({
    ...row,
    days_of_week: JSON.parse(row.days_of_week),
    enabled: row.enabled === 1,
  }));
}

export function insertScheduleItem(item: ScheduleItem): void {
  db.runSync(
    'INSERT INTO schedule_items VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [item.id, item.title, item.category, item.start_time, item.recurrence,
     JSON.stringify(item.days_of_week), item.enabled ? 1 : 0, item.created_at]
  );
}

export function updateScheduleItem(item: ScheduleItem): void {
  db.runSync(
    `UPDATE schedule_items
     SET title=?, category=?, start_time=?, recurrence=?, days_of_week=?, enabled=?
     WHERE id=?`,
    [item.title, item.category, item.start_time, item.recurrence,
     JSON.stringify(item.days_of_week), item.enabled ? 1 : 0, item.id]
  );
}

export function deleteScheduleItem(id: string): void {
  db.runSync('DELETE FROM schedule_items WHERE id = ?', [id]);
}

export function insertDefaultSchedules(): void {
  const count = (db.getFirstSync<{ n: number }>('SELECT COUNT(*) as n FROM schedule_items') as { n: number }).n;
  if (count > 0) return;
  const now = Date.now();
  for (const tpl of DEFAULT_SCHEDULES) {
    db.runSync(
      'INSERT INTO schedule_items VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [`default-${tpl.category}-${now}`, tpl.title, tpl.category, tpl.start_time, 'daily', '[]', 1, now]
    );
  }
}
