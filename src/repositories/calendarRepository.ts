import * as SQLite from 'expo-sqlite';
import { CalendarPlan } from '../types';

const db = SQLite.openDatabaseSync('vakt-i-omur.db');

export function getPlansForDay(date: string): CalendarPlan[] {
  const d = new Date(date + 'T00:00:00');
  const weekday = d.getDay(); // 0=Sun…6=Sat
  return db.getAllSync<CalendarPlan>(
    `SELECT * FROM calendar_plans WHERE
      (recurrence = 'none' AND date = ?)
      OR (recurrence = 'daily')
      OR (recurrence = 'weekly' AND weekday = ?)
    ORDER BY start_time`,
    [date, weekday]
  );
}

export function getAllPlans(): CalendarPlan[] {
  return db.getAllSync<CalendarPlan>(
    'SELECT * FROM calendar_plans ORDER BY recurrence DESC, start_time'
  );
}

export function insertPlan(plan: CalendarPlan): void {
  db.runSync(
    'INSERT INTO calendar_plans (id, date, start_time, dhikr_id, category, title, recurrence, weekday, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [plan.id, plan.date, plan.start_time, plan.dhikr_id, plan.category, plan.title, plan.recurrence, plan.weekday, plan.created_at]
  );
}

export function updatePlan(plan: CalendarPlan): void {
  db.runSync(
    'UPDATE calendar_plans SET date=?, start_time=?, dhikr_id=?, category=?, title=?, recurrence=?, weekday=? WHERE id=?',
    [plan.date, plan.start_time, plan.dhikr_id, plan.category, plan.title, plan.recurrence, plan.weekday, plan.id]
  );
}

export function deletePlan(id: string): void {
  db.runSync('DELETE FROM calendar_plans WHERE id=?', [id]);
}

export function getDaysWithPlans(yearMonth: string): string[] {
  const rows = db.getAllSync<{ date: string }>(
    `SELECT DISTINCT date FROM calendar_plans
     WHERE recurrence = 'none' AND date LIKE ?`,
    [`${yearMonth}-%`]
  );
  return rows.map((r) => r.date);
}

export function hasAnyDailyPlans(): boolean {
  const row = db.getFirstSync<{ n: number }>(
    `SELECT COUNT(*) as n FROM calendar_plans WHERE recurrence = 'daily' OR recurrence = 'weekly'`
  );
  return (row?.n ?? 0) > 0;
}
