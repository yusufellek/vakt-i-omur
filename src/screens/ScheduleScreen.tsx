import React, { useCallback } from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { useAppStore } from '../store/appStore';
import { CalendarPlan } from '../types';
import { getCategoryMeta } from '../constants/categories';
import { colors, spacing, radius, fontSize } from '../constants/theme';
import Icon from '../components/Icon';

type Nav = StackNavigationProp<RootStackParamList, 'Schedule'>;

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function groupPlans(plans: CalendarPlan[]) {
  const daily = plans.filter((p) => p.recurrence === 'daily').sort((a, b) => a.start_time.localeCompare(b.start_time));
  const weekly = plans.filter((p) => p.recurrence === 'weekly').sort((a, b) => (a.weekday ?? 0) - (b.weekday ?? 0));
  const once = plans.filter((p) => p.recurrence === 'none').sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));

  const sections = [];
  if (daily.length > 0) sections.push({ title: 'Every Day', data: daily });
  if (weekly.length > 0) sections.push({ title: 'Every Week', data: weekly });
  if (once.length > 0) sections.push({ title: 'One Time', data: once });
  return sections;
}

export default function ScheduleScreen() {
  const navigation = useNavigation<Nav>();
  const plans = useAppStore((s) => s.plans);
  const loadPlans = useAppStore((s) => s.loadPlans);
  const deletePlan = useAppStore((s) => s.deletePlan);
  const completedToday = useAppStore((s) => s.completedToday);
  const currentStreak = useAppStore((s) => s.currentStreak);
  const refreshStats = useAppStore((s) => s.refreshStats);

  useFocusEffect(
    useCallback(() => {
      loadPlans();
      refreshStats();
    }, [loadPlans, refreshStats])
  );

  function handleDelete(plan: CalendarPlan) {
    Alert.alert('Delete', 'Are you sure you want to delete this plan?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePlan(plan.id) },
    ]);
  }

  const sections = groupPlans(plans);

  function subtitleFor(plan: CalendarPlan): string {
    if (plan.recurrence === 'weekly' && plan.weekday != null) return `Every ${WEEKDAY_NAMES[plan.weekday]}`;
    if (plan.recurrence === 'none' && plan.date) {
      return new Date(plan.date + 'T00:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long' });
    }
    return '';
  }

  return (
    <View style={styles.container}>
      <View style={styles.statsBanner}>
        <Text style={styles.statsText}>
          {completedToday === 0 ? 'No dhikr completed today yet' : `${completedToday} dhikr completed today ✓`}
        </Text>
        {currentStreak > 0 && (
          <View style={styles.streakRow}>
            <Icon name="flame" size={14} color={colors.primary} strokeWidth={1.6} />
            <Text style={styles.streakText}>{currentStreak} days</Text>
          </View>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No plans yet.</Text>
            <Text style={styles.emptySubtext}>Add a plan from the calendar or the + button.</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const cat = getCategoryMeta(item.category);
          const subtitle = subtitleFor(item);
          return (
            <View style={styles.row}>
              <View style={[styles.accent, { backgroundColor: cat.color }]} />
              <View style={styles.rowBody}>
                <Text style={styles.time}>{item.start_time}</Text>
                <View style={styles.info}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.category}>{cat.label_tr}{subtitle ? ` · ${subtitle}` : ''}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('AddPlan', { plan: item })}
                style={styles.editBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.editTxt}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(item)}
                style={styles.deleteBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.deleteTxt}>Delete</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddPlan', { defaultRecurrence: 'daily' })}
      >
        <Text style={styles.fabTxt}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  statsBanner: {
    backgroundColor: colors.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: colors.primaryBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '500', flex: 1 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: spacing.sm },
  streakText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '700' },
  listContent: { paddingBottom: 80 },
  sectionHeader: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: { fontSize: fontSize.xs, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' },
  empty: { marginTop: 60, alignItems: 'center' },
  emptyText: { fontSize: 18, color: colors.textSecondary, marginBottom: spacing.sm },
  emptySubtext: { fontSize: fontSize.sm, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  accent: { width: 4, height: 40, borderRadius: 2, marginRight: 12 },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  time: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, width: 48 },
  info: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '500', color: colors.text },
  category: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  editBtn: { paddingHorizontal: 8 },
  editTxt: { color: colors.primary, fontSize: fontSize.sm },
  deleteBtn: { paddingHorizontal: 8 },
  deleteTxt: { color: colors.danger, fontSize: fontSize.sm },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  fabTxt: { color: colors.textInverse, fontSize: 28, lineHeight: 32 },
});
