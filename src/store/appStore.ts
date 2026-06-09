import { create } from 'zustand';
import { CalendarPlan, DhikrItem } from '../types';
import {
  getAllPlans,
  insertPlan,
  updatePlan,
  deletePlan,
} from '../repositories/calendarRepository';
import {
  getCompletedDhikrsToday,
  recordCompletedDhikr,
  getStreakDays,
  getLongestStreak,
} from '../repositories/dhikrRepository';
import { reschedulePlans } from '../services/notificationService';
import { getDailyDhikr } from '../services/dailyDhikrService';

interface AppState {
  plans: CalendarPlan[];
  completedToday: number;
  currentStreak: number;
  longestStreak: number;
  dailyDhikr: DhikrItem | null;
  hasOnboarded: boolean | null;
  notificationsEnabled: boolean;

  loadPlans: () => void;
  addPlan: (plan: CalendarPlan) => void;
  updatePlan: (plan: CalendarPlan) => void;
  deletePlan: (id: string) => void;
  recordCompletion: (dhikrId: string) => void;
  refreshStats: () => void;
  loadStreak: () => void;
  loadDailyDhikr: () => void;
  setHasOnboarded: (val: boolean) => void;
  setNotificationsEnabled: (val: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  plans: [],
  completedToday: 0,
  currentStreak: 0,
  longestStreak: 0,
  dailyDhikr: null,
  hasOnboarded: null,
  notificationsEnabled: true,

  loadPlans: () => {
    const plans = getAllPlans();
    set({ plans });
    reschedulePlans(plans);
  },

  addPlan: (plan) => {
    insertPlan(plan);
    const plans = getAllPlans();
    set({ plans });
    reschedulePlans(plans);
  },

  updatePlan: (plan) => {
    updatePlan(plan);
    const plans = getAllPlans();
    set({ plans });
    reschedulePlans(plans);
  },

  deletePlan: (id) => {
    deletePlan(id);
    const plans = getAllPlans();
    set({ plans });
    reschedulePlans(plans);
  },

  recordCompletion: (dhikrId) => {
    recordCompletedDhikr(dhikrId);
    set({
      completedToday: getCompletedDhikrsToday(),
      currentStreak: getStreakDays(),
      longestStreak: getLongestStreak(),
    });
  },

  refreshStats: () => {
    set({
      completedToday: getCompletedDhikrsToday(),
      currentStreak: getStreakDays(),
      longestStreak: getLongestStreak(),
    });
  },

  loadStreak: () => {
    set({ currentStreak: getStreakDays(), longestStreak: getLongestStreak() });
  },

  loadDailyDhikr: () => {
    set({ dailyDhikr: getDailyDhikr() });
  },

  setHasOnboarded: (val) => set({ hasOnboarded: val }),

  setNotificationsEnabled: (val) => {
    set({ notificationsEnabled: val });
    import('@react-native-async-storage/async-storage').then(({ default: AsyncStorage }) => {
      AsyncStorage.setItem('notificationsEnabled', String(val));
    });
    if (val) {
      reschedulePlans(getAllPlans());
    } else {
      import('expo-notifications').then(({ cancelAllScheduledNotificationsAsync }) => {
        cancelAllScheduledNotificationsAsync();
      });
    }
  },
}));
