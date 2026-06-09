import React, { useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import TimePickerModal from '../components/TimePickerModal';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { useAppStore } from '../store/appStore';
import { CalendarPlan, DhikrCategory, DhikrItem } from '../types';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';
import dhikrData from '../data/dhikr-data.json';

type Nav = StackNavigationProp<RootStackParamList, 'AddIbadet'>;
type RouteT = RouteProp<RootStackParamList, 'AddIbadet'>;

const allDhikrs = dhikrData as DhikrItem[];

const CATEGORIES: { label: string; category: DhikrCategory }[] = [
  { label: 'Obligatory Worship', category: 'prayer'    },
  { label: 'Daily Sunnah',       category: 'waking'    },
  { label: 'Personal Wird',      category: 'work_task' },
];

function firstDhikrIdForCategory(category: DhikrCategory): string {
  return allDhikrs.find((d) => d.category === category)?.id ?? `${category}-1`;
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

export default function AddIbadetScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { defaultDate } = route.params ?? {};

  const addPlan = useAppStore((s) => s.addPlan);
  const currentStreak = useAppStore((s) => s.currentStreak);

  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DhikrCategory>('prayer');
  const [time, setTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(5, 30, 0, 0);
    return d;
  });
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: {
        backgroundColor: colors.background,
        shadowColor: 'transparent',
        elevation: 0,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      } as any,
      headerTitleStyle: {
        fontFamily: fontFamily.display,
        fontSize: fontSize.md,
        color: colors.primary,
      },
      headerTintColor: colors.primary,
      title: 'Add New Dhikr / Worship',
      headerLeft: () => (
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginLeft: spacing.sm, padding: 4 }}>
          <Icon name="x" size={22} color={colors.primary} strokeWidth={1.8} />
        </TouchableOpacity>
      ),
      headerRight: () =>
        currentStreak > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: spacing.md }}>
            <Text style={{ fontFamily: fontFamily.label, fontSize: fontSize.md, color: colors.primary }}>{currentStreak}</Text>
            <Icon name="flame" size={16} color={colors.primary} strokeWidth={1.4} />
          </View>
        ) : null,
    });
  }, [navigation, currentStreak]);

  function formatTime(d: Date): string {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function handleSave() {
    const startTime = formatTime(time);
    const plan: CalendarPlan = {
      id: `plan-${Date.now()}`,
      date: null,
      start_time: startTime,
      dhikr_id: firstDhikrIdForCategory(selectedCategory),
      category: selectedCategory,
      title: title.trim() || (CATEGORIES.find((c) => c.category === selectedCategory)?.label ?? 'Dhikr'),
      recurrence: 'daily',
      weekday: null,
      created_at: Date.now(),
    };
    addPlan(plan);
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Decoration */}
        <View style={styles.decoration}>
          <View style={styles.decorIcon}>
            <Icon name="crescent-star" size={28} color={colors.primary} strokeWidth={1.4} />
          </View>
          <Text style={styles.decorText}>The healing of the soul begins with intention.</Text>
        </View>

        {/* Worship Name */}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Worship Name</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Morning Dhikr or Surah Yasin"
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
          />
        </View>

        {/* Kategori chips */}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((cat) => {
              const active = cat.category === selectedCategory;
              return (
                <TouchableOpacity
                  key={cat.category}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedCategory(cat.category)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Bento: Time */}
        <TouchableOpacity
          style={styles.bentoCard}
          onPress={() => setShowTimePicker(true)}
          activeOpacity={0.8}
        >
          <View style={styles.bentoLabel}>
            <Icon name="clock" size={16} color={colors.textSecondary} strokeWidth={1.6} />
            <Text style={styles.bentoLabelTxt}>Time</Text>
          </View>
          <View style={styles.bentoValueRow}>
            <Text style={styles.bentoValue}>{formatTime(time)}</Text>
            <Icon name="pencil" size={14} color={colors.primary} strokeWidth={1.6} />
          </View>
        </TouchableOpacity>

        <TimePickerModal
          visible={showTimePicker}
          value={time}
          onConfirm={(date) => { setTime(date); setShowTimePicker(false); }}
          onCancel={() => setShowTimePicker(false)}
        />

        {/* Reminder toggle */}
        <View style={styles.reminderCard}>
          <View style={styles.reminderLeft}>
            <View style={styles.reminderIconWrap}>
              <Icon name="bell" size={20} color={colors.primary} strokeWidth={1.6} />
            </View>
            <View>
              <Text style={styles.reminderTitle}>Reminder</Text>
              <Text style={styles.reminderSub}>Receive a notification when it's time</Text>
            </View>
          </View>
          <Switch
            value={notifEnabled}
            onValueChange={setNotifEnabled}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.background}
          />
        </View>

        {/* Quran verse card */}
        <View style={styles.verseCard}>
          <Text style={styles.verseText}>
            "Verily, in the remembrance of Allah do hearts find rest."
          </Text>
          <Text style={styles.verseSource}>Ra'd, 28</Text>
        </View>

        {/* Save button */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <Icon name="check-circle" size={18} color={colors.textInverse} strokeWidth={1.8} />
          <Text style={styles.saveTxt}>Add to My Plan</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },

  // ── Decoration ────────────────────────────────────────────────────
  decoration: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  decorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorText: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.primary,
    opacity: 0.7,
  },

  // ── Field ─────────────────────────────────────────────────────────
  field: { gap: spacing.xs },
  fieldLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    paddingHorizontal: 2,
  },

  // ── Text input ────────────────────────────────────────────────────
  input: {
    height: 56,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    color: colors.text,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 2,
  },

  // ── Category chips ────────────────────────────────────────────────
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  chipTxtActive: {
    color: colors.textInverse,
  },

  // ── Bento card ────────────────────────────────────────────────────
  bentoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 2,
  },
  bentoLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bentoLabelTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  bentoValueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoValue: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xxl,
    color: colors.primary,
  },

  // ── Reminder ──────────────────────────────────────────────────────
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 2,
  },
  reminderLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  reminderIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.text,
  },
  reminderSub: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },

  // ── Verse card ────────────────────────────────────────────────────
  verseCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  verseText: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.md,
    color: colors.textInverse,
    lineHeight: 24,
    fontStyle: 'italic',
    opacity: 0.95,
  },
  verseSource: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.textInverse,
    opacity: 0.6,
    marginTop: 4,
  },

  // ── Save button ───────────────────────────────────────────────────
  saveBtn: {
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.textInverse,
    letterSpacing: 0.3,
  },
});
