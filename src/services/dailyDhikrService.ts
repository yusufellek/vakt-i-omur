import dhikrData from '../data/dhikr-data.json';
import { DhikrItem } from '../types';

const allItems = dhikrData as DhikrItem[];

export function getDailyDhikr(): DhikrItem {
  const featured = allItems.filter((i) => i.featured);
  const pool = featured.length > 0 ? featured : allItems;
  const dayIndex = Math.floor(Date.now() / 86400000);
  return pool[dayIndex % pool.length];
}
