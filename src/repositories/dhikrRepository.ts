import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('vakt-i-omur.db');

export function recordCompletedDhikr(dhikrId: string): void {
  const id = `${dhikrId}-${Date.now()}`;
  db.runSync('INSERT INTO completed_dhikrs VALUES (?, ?, ?)', [id, dhikrId, Date.now()]);
}

export function getCompletedDhikrsToday(): number {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const row = db.getFirstSync<{ n: number }>(
    'SELECT COUNT(*) as n FROM completed_dhikrs WHERE completed_at >= ?',
    [startOfDay.getTime()]
  );
  return (row as { n: number }).n;
}

export function getCompletedDhikrsTotal(): number {
  const row = db.getFirstSync<{ n: number }>('SELECT COUNT(*) as n FROM completed_dhikrs');
  return (row as { n: number }).n;
}

export function getCompletedDhikrCountForDate(dateStr: string): number {
  const start = new Date(dateStr + 'T00:00:00');
  const end = new Date(dateStr + 'T00:00:00');
  end.setDate(end.getDate() + 1);
  const row = db.getFirstSync<{ n: number }>(
    'SELECT COUNT(*) as n FROM completed_dhikrs WHERE completed_at >= ? AND completed_at < ?',
    [start.getTime(), end.getTime()]
  );
  return (row as { n: number }).n;
}

export function getCompletedDaysInMonth(yearMonth: string): string[] {
  // yearMonth format: "2026-05"
  const rows = db.getAllSync<{ day: string }>(
    "SELECT DISTINCT DATE(completed_at/1000, 'unixepoch', 'localtime') as day " +
    "FROM completed_dhikrs WHERE day LIKE ? ORDER BY day",
    [`${yearMonth}-%`]
  );
  return rows.map((r) => r.day);
}

export function getLongestStreak(): number {
  const rows = db.getAllSync<{ day: string }>(
    "SELECT DISTINCT DATE(completed_at/1000, 'unixepoch', 'localtime') as day " +
    'FROM completed_dhikrs ORDER BY day DESC'
  );
  if (rows.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < rows.length; i++) {
    const prev = new Date(rows[i - 1].day);
    const curr = new Date(rows[i].day);
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

export function getRecentCompletions(limit: number): { id: string; dhikrId: string; completedAt: number }[] {
  const rows = db.getAllSync<{ id: string; dhikr_id: string; completed_at: number }>(
    'SELECT id, dhikr_id, completed_at FROM completed_dhikrs ORDER BY completed_at DESC LIMIT ?',
    [limit]
  );
  return rows.map((r) => ({ id: r.id, dhikrId: r.dhikr_id, completedAt: r.completed_at }));
}

export function getStreakDays(): number {
  const rows = db.getAllSync<{ day: string }>(
    "SELECT DISTINCT DATE(completed_at/1000, 'unixepoch', 'localtime') as day " +
    'FROM completed_dhikrs ORDER BY day DESC'
  );
  if (rows.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split('T')[0];

  const expected = new Date(today);
  if (rows[0].day !== todayStr) {
    // If today isn't completed yet, start from yesterday — streak is preserved
    expected.setDate(expected.getDate() - 1);
  }

  let streak = 0;
  for (const row of rows) {
    const expStr = expected.toISOString().split('T')[0];
    if (row.day !== expStr) break;
    streak++;
    expected.setDate(expected.getDate() - 1);
  }
  return streak;
}
