import { DhikrCategory } from '../types';
import { IconName } from '../components/Icon';

export interface DefaultScheduleTemplate {
  title: string;
  category: DhikrCategory;
  start_time: string;
  iconName: IconName;
}

export const DEFAULT_SCHEDULES: DefaultScheduleTemplate[] = [
  { title: 'Upon Waking',      category: 'waking',        start_time: '06:30', iconName: 'sunrise' },
  { title: 'Leaving Home',     category: 'leaving_home',  start_time: '08:00', iconName: 'door' },
  { title: 'Dhuhr Prayer',     category: 'prayer',        start_time: '13:00', iconName: 'mosque' },
  { title: 'Entering Home',    category: 'entering_home', start_time: '19:00', iconName: 'home' },
  { title: 'Before Sleep',     category: 'sleeping',      start_time: '22:30', iconName: 'moon' },
];
