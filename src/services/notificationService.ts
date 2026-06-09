import * as Notifications from 'expo-notifications';
import { CalendarPlan, DhikrItem } from '../types';
import dhikrData from '../data/dhikr-data.json';

let isRescheduling = false;
const MAX_SLOTS = 60;
const DAYS_AHEAD = 14;

const allDhikrItems = dhikrData as DhikrItem[];

// Triggerable units per category — one unit per group, or one per dhikr if ungrouped
interface DhikrUnit { dhikrId: string; groupId: string | null; }

function getUnitsForCategory(category: string): DhikrUnit[] {
  const items = allDhikrItems
    .filter((i) => i.category === category)
    .sort((a, b) => a.order - b.order);
  const units: DhikrUnit[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (item.group_id) {
      if (!seen.has(item.group_id)) { seen.add(item.group_id); units.push({ dhikrId: item.id, groupId: item.group_id }); }
    } else {
      units.push({ dhikrId: item.id, groupId: null });
    }
  }
  return units.length > 0 ? units : [{ dhikrId: `${category}-1`, groupId: null }];
}

export async function cancelAll(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function reschedulePlans(plans: CalendarPlan[]): Promise<void> {
  if (isRescheduling) return;
  isRescheduling = true;
  try {
    await cancelAll();
    if (plans.length === 0) return;

    const now = new Date();
    let scheduled = 0;
    // Tracks how many times each plan has fired → used for rotation
    const planCounters: Record<string, number> = {};

    outer: for (let dayOffset = 0; dayOffset < DAYS_AHEAD; dayOffset++) {
      const date = new Date(now);
      date.setDate(date.getDate() + dayOffset);
      const dateStr = date.toISOString().split('T')[0];
      const weekday = date.getDay();

      for (const plan of plans) {
        const applies =
          (plan.recurrence === 'none' && plan.date === dateStr) ||
          plan.recurrence === 'daily' ||
          (plan.recurrence === 'weekly' && plan.weekday === weekday);

        if (!applies) continue;

        const [h, m] = plan.start_time.split(':').map(Number);
        const trigger = new Date(date);
        trigger.setHours(h, m, 0, 0);
        if (trigger <= now) continue;

        if (scheduled >= MAX_SLOTS) break outer;

        // Cycle through dhikrs in the category
        const units = getUnitsForCategory(plan.category);
        const counter = planCounters[plan.id] ?? 0;
        const unit = units[counter % units.length];
        planCounters[plan.id] = counter + 1;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: plan.title,
            body: plan.category,
            data: {
              category: plan.category,
              dhikrId: unit.dhikrId,
              groupId: unit.groupId,
              sequenceIndex: 0,
            },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
        });
        scheduled++;
      }
    }
  } finally {
    isRescheduling = false;
  }
}

// Backward-compat — App.tsx AppState listener uses this
export async function rescheduleAll(items: any[]): Promise<void> {
  const { getAllPlans } = require('../repositories/calendarRepository');
  return reschedulePlans(getAllPlans());
}

export function getSlotWarning(plans: CalendarPlan[]): boolean {
  const dailyCount = plans.filter((p) => p.recurrence === 'daily' || p.recurrence === 'weekly').length;
  return dailyCount > 9;
}
