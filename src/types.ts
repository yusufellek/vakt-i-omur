export type DhikrCategory =
  | 'traveling'
  | 'eating'
  | 'sleeping'
  | 'waking'
  | 'entering_home'
  | 'leaving_home'
  | 'work_task'
  | 'prayer';

export interface ScheduleItem {
  id: string;
  title: string;
  category: DhikrCategory;
  start_time: string;
  recurrence: 'daily' | 'weekly';
  days_of_week: number[];
  enabled: boolean;
  created_at: number;
}

export interface CalendarPlan {
  id: string;
  date: string | null;
  start_time: string;
  dhikr_id: string;
  category: DhikrCategory;
  title: string;
  recurrence: 'none' | 'daily' | 'weekly';
  weekday: number | null;
  created_at: number;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: number;
}

export interface DhikrItem {
  id: string;
  category: DhikrCategory;
  group_id: string | null;
  order: number;
  arabic: string;
  transliteration: string;
  translation_en: string;
  translation_tr: string;
  source: string;
  count: number;
  featured?: boolean;
}
