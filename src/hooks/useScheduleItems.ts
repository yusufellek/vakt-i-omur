import { useState, useCallback } from 'react';
import { ScheduleItem } from '../types';
import { getScheduleItems, deleteScheduleItem } from '../repositories/scheduleRepository';
import { rescheduleAll } from '../services/notificationService';

export function useScheduleItems() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    const rows = getScheduleItems();
    setItems(rows);
    setLoading(false);
  }, []);

  const deleteItem = useCallback((id: string) => {
    deleteScheduleItem(id);
    const updated = getScheduleItems();
    setItems(updated);
    rescheduleAll(updated);
  }, []);

  return { items, loading, refresh, deleteItem };
}
