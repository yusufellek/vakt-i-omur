import { DhikrCategory } from '../types';

export interface CategoryMeta {
  key: DhikrCategory;
  label_tr: string;
  label_en: string;
  icon: string;
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { key: 'waking',        label_tr: 'Uyanma',             label_en: 'Waking Up',     icon: 'sunny-outline',       color: '#e8a020' },
  { key: 'sleeping',      label_tr: 'Uyku',               label_en: 'Sleeping',      icon: 'moon-outline',        color: '#5c6bc0' },
  { key: 'prayer',        label_tr: 'Namaz',              label_en: 'Prayer',        icon: 'hand-left-outline',   color: '#7b1fa2' },
  { key: 'leaving_home',  label_tr: 'Evden Çıkış',        label_en: 'Leaving Home',  icon: 'walk-outline',        color: '#1565c0' },
  { key: 'entering_home', label_tr: 'Eve Giriş',          label_en: 'Entering Home', icon: 'home-outline',        color: '#2e7d32' },
  { key: 'traveling',     label_tr: 'Seyahat / Yolculuk', label_en: 'Traveling',     icon: 'compass-outline',     color: '#00838f' },
  { key: 'eating',        label_tr: 'Yemek',              label_en: 'Eating',        icon: 'restaurant-outline',  color: '#c62828' },
  { key: 'work_task',     label_tr: 'İş / Görev',         label_en: 'Work / Task',   icon: 'briefcase-outline',   color: '#4e342e' },
];

export function getCategoryMeta(key: DhikrCategory): CategoryMeta {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[0];
}
