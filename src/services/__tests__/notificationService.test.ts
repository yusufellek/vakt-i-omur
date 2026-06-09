import { reschedulePlans, getSlotWarning } from '../notificationService';
import * as Notifications from 'expo-notifications';
import { CalendarPlan } from '../../types';

jest.mock('expo-notifications');
jest.mock('../../data/dhikr-data.json', () => [
  { id: 'prayer-1', category: 'prayer', group_id: null, order: 1, arabic: 'test', transliteration: 'test', translation_en: '', translation_tr: '', source: '', count: 1 },
]);

const mockCancel = Notifications.cancelAllScheduledNotificationsAsync as jest.Mock;
const mockSchedule = Notifications.scheduleNotificationAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockCancel.mockResolvedValue(undefined);
  mockSchedule.mockResolvedValue('mock-id');
});

const basePlan: CalendarPlan = {
  id: '1',
  date: null,
  title: 'Test',
  category: 'prayer',
  dhikr_id: 'prayer-1',
  start_time: '23:59',
  recurrence: 'daily',
  weekday: null,
  created_at: 0,
};

test('0 plans → cancel only, schedule nothing', async () => {
  await reschedulePlans([]);
  expect(mockCancel).toHaveBeenCalledTimes(1);
  expect(mockSchedule).not.toHaveBeenCalled();
});

test('daily plan at 23:59 → up to 14 triggers over 2 weeks', async () => {
  await reschedulePlans([basePlan]);
  expect(mockSchedule.mock.calls.length).toBeGreaterThanOrEqual(13);
  expect(mockSchedule.mock.calls.length).toBeLessThanOrEqual(14);
});

test('weekly plan → only matching weekday triggers', async () => {
  const now = new Date();
  const targetDay = (now.getDay() + 2) % 7;
  const plan: CalendarPlan = { ...basePlan, recurrence: 'weekly', weekday: targetDay };
  await reschedulePlans([plan]);
  const count = mockSchedule.mock.calls.length;
  expect(count).toBeGreaterThanOrEqual(1);
  expect(count).toBeLessThanOrEqual(3);
});

test('>9 recurring plans → getSlotWarning returns true', () => {
  const plans = Array.from({ length: 10 }, (_, i): CalendarPlan => ({ ...basePlan, id: String(i) }));
  expect(getSlotWarning(plans)).toBe(true);
});

test('≤9 recurring plans → getSlotWarning returns false', () => {
  const plans = Array.from({ length: 9 }, (_, i): CalendarPlan => ({ ...basePlan, id: String(i) }));
  expect(getSlotWarning(plans)).toBe(false);
});
