import { DhikrItem } from '../types';
import { useAppStore } from '../store/appStore';

export function useDhikrStats() {
  const completedToday = useAppStore((s) => s.completedToday);
  const currentStreak = useAppStore((s) => s.currentStreak);
  const dailyDhikr = useAppStore((s) => s.dailyDhikr) as DhikrItem | null;
  const refresh = useAppStore((s) => s.refreshStats);

  return { completedToday, currentStreak, dailyDhikr, refresh };
}
