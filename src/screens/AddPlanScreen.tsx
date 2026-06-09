import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import TimePickerModal from '../components/TimePickerModal';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { useAppStore } from '../store/appStore';
import { CalendarPlan, DhikrCategory, DhikrItem } from '../types';
import { CATEGORIES, getCategoryMeta } from '../constants/categories';
import { colors, spacing, radius, fontSize } from '../constants/theme';
import dhikrData from '../data/dhikr-data.json';

type Nav = StackNavigationProp<RootStackParamList, 'AddPlan'>;
type RouteT = RouteProp<RootStackParamList, 'AddPlan'>;

const allDhikrs = dhikrData as DhikrItem[];
// Mon-first display order; WEEKDAY_VALUES maps display index → JS getDay() value
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0];

function firstDhikrIdForCategory(category: DhikrCategory): string {
  const item = allDhikrs.find((d) => d.category === category);
  return item?.id ?? `${category}-1`;
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export default function AddPlanScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { plan: editPlan, defaultDate, defaultRecurrence } = route.params ?? {};

  const addPlan = useAppStore((s) => s.addPlan);
  const doUpdatePlan = useAppStore((s) => s.updatePlan);

  const [category, setCategory] = useState<DhikrCategory>(
    editPlan?.category ?? 'waking'
  );
  const [time, setTime] = useState<Date>(() => {
    const d = new Date();
    if (editPlan) {
      const [h, m] = editPlan.start_time.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    } else {
      d.setMinutes(0, 0, 0);
    }
    return d;
  });
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekly'>(
    editPlan?.recurrence ?? defaultRecurrence ?? 'daily'
  );
  const [weekday, setWeekday] = useState<number>(
    editPlan?.weekday ?? new Date().getDay()
  );
  const [date] = useState<string>(editPlan?.date ?? defaultDate ?? todayStr());

  function formatTime(d: Date): string {
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  function handleSave() {
    const startTime = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
    const cat = getCategoryMeta(category);

    const plan: CalendarPlan = {
      id: editPlan?.id ?? `plan-${Date.now()}`,
      date: recurrence === 'none' ? date : null,
      start_time: startTime,
      dhikr_id: editPlan?.dhikr_id ?? firstDhikrIdForCategory(category),
      category,
      title: cat.label_tr,
      recurrence,
      weekday: recurrence === 'weekly' ? weekday : null,
      created_at: editPlan?.created_at ?? Date.now(),
    };

    if (editPlan) {
      doUpdatePlan(plan);
    } else {
      addPlan(plan);
    }
    navigation.goBack();
  }

  const selectedCat = getCategoryMeta(category);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Activity / Category */}
      <Text style={styles.sectionLabel}>ACTIVITY</Text>
      <Text style={styles.sectionHint}>
        At which moment do you want to do dhikr? The app will automatically assign the appropriate dhikr for that time.
      </Text>
      <View style={styles.categoryGrid}>
        {CATEGORIES.map((cat) => {
          const active = cat.key === category;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.categoryCard,
                active && { borderColor: cat.color, backgroundColor: cat.color + '18' },
              ]}
              onPress={() => setCategory(cat.key)}
              activeOpacity={0.75}
            >
              <View style={[styles.categoryDot, { backgroundColor: cat.color }]} />
              <Text style={[styles.categoryLabel, active && { color: cat.color, fontWeight: '700' }]}>
                {cat.label_tr}
              </Text>
              {active && <Text style={[styles.checkmark, { color: cat.color }]}>✓</Text>}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Time */}
      <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>TIME</Text>
      <TouchableOpacity style={styles.timeRow} onPress={() => setShowTimePicker(true)}>
        <Text style={styles.timeValue}>{formatTime(time)}</Text>
        <Text style={styles.timeEdit}>Change</Text>
      </TouchableOpacity>
      <TimePickerModal
        visible={showTimePicker}
        value={time}
        onConfirm={(date) => { setTime(date); setShowTimePicker(false); }}
        onCancel={() => setShowTimePicker(false)}
      />

      {/* Recurrence */}
      <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>REPEAT</Text>
      <View style={styles.recurrenceRow}>
        {(['none', 'daily', 'weekly'] as const).map((r) => {
          const label = r === 'none' ? 'Today only' : r === 'daily' ? 'Every day' : 'Every week';
          return (
            <TouchableOpacity
              key={r}
              style={[styles.recurrenceBtn, recurrence === r && styles.recurrenceBtnActive]}
              onPress={() => setRecurrence(r)}
            >
              <Text style={[styles.recurrenceTxt, recurrence === r && styles.recurrenceTxtActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {recurrence === 'weekly' && (
        <View style={styles.weekdayRow}>
          {WEEKDAY_LABELS.map((label, displayIdx) => {
            const value = WEEKDAY_VALUES[displayIdx];
            return (
              <TouchableOpacity
                key={label}
                style={[styles.weekdayBtn, weekday === value && styles.weekdayBtnActive]}
                onPress={() => setWeekday(value)}
              >
                <Text style={[styles.weekdayTxt, weekday === value && styles.weekdayTxtActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Preview */}
      <View style={[styles.previewCard, { borderLeftColor: selectedCat.color }]}>
        <Text style={styles.previewTitle}>
          {selectedCat.label_tr} · {formatTime(time)}
        </Text>
        <Text style={styles.previewSub}>
          The app will automatically select the appropriate dhikr for the {selectedCat.label_tr.toLowerCase()} time.
        </Text>
      </View>

      {/* Save */}
      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveTxt}>{editPlan ? 'Update' : 'Save Plan'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 48 },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  sectionHint: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  categoryGrid: { gap: spacing.sm },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  categoryDot: { width: 10, height: 10, borderRadius: 5 },
  categoryLabel: { flex: 1, fontSize: fontSize.md, color: colors.text },
  checkmark: { fontSize: fontSize.md, fontWeight: '700' },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  timeValue: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  timeEdit: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '600' },
  recurrenceRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  recurrenceBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  recurrenceBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  recurrenceTxt: { fontSize: fontSize.sm, color: colors.textSecondary },
  recurrenceTxtActive: { color: colors.primary, fontWeight: '700' },
  weekdayRow: { flexDirection: 'row', gap: 6, marginBottom: spacing.md, flexWrap: 'wrap' },
  weekdayBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  weekdayBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  weekdayTxt: { fontSize: fontSize.xs, color: colors.textSecondary },
  weekdayTxtActive: { color: colors.textInverse, fontWeight: '700' },
  previewCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewTitle: { fontSize: fontSize.md, fontWeight: '600', color: colors.text, marginBottom: 4 },
  previewSub: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20 },
  saveBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveTxt: { color: colors.textInverse, fontSize: fontSize.lg, fontWeight: '700' },
});
