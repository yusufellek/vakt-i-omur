import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppStore } from '../store/appStore';
import {
  getCompletedDaysInMonth,
  getCompletedDhikrsTotal,
  getRecentCompletions,
} from '../repositories/dhikrRepository';
import dhikrData from '../data/dhikr-data.json';
import { DhikrItem } from '../types';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';

const allItems = dhikrData as DhikrItem[];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatYearMonth(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

// Monday = 0 offset for the first day of month (0=Mon … 6=Sun)
function firstDayOffset(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay(); // 0=Sun
  return (day + 6) % 7; // convert to Mon-first
}

type Completion = { id: string; dhikrId: string; completedAt: number };

export default function StreakScreen() {
  const navigation = useNavigation();
  const currentStreak = useAppStore((s) => s.currentStreak);
  const longestStreak = useAppStore((s) => s.longestStreak);
  const refreshStats = useAppStore((s) => s.refreshStats);

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  const [completedDays, setCompletedDays] = useState<Set<string>>(new Set());
  const [totalDhikrs, setTotalDhikrs] = useState(0);
  const [recentCompletions, setRecentCompletions] = useState<Completion[]>([]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: {
        backgroundColor: colors.surface,
        shadowColor: 'transparent',
        elevation: 0,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      } as any,
      headerTitleStyle: {
        fontFamily: fontFamily.display,
        fontSize: fontSize.lg,
        color: colors.primary,
      },
      headerTintColor: colors.primary,
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      refreshStats();
      setTotalDhikrs(getCompletedDhikrsTotal());
      setRecentCompletions(getRecentCompletions(10));
    }, [refreshStats])
  );

  // Reload heatmap when month changes
  React.useEffect(() => {
    const ym = formatYearMonth(calYear, calMonth);
    const days = getCompletedDaysInMonth(ym);
    setCompletedDays(new Set(days));
  }, [calYear, calMonth]);

  function prevMonth() {
    if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); }
    else setCalMonth(m => m - 1);
  }
  function nextMonth() {
    const now = new Date();
    if (calYear > now.getFullYear() || (calYear === now.getFullYear() && calMonth >= now.getMonth())) return;
    if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); }
    else setCalMonth(m => m + 1);
  }

  const isCurrentMonth = calYear === today.getFullYear() && calMonth === today.getMonth();
  const totalDays = daysInMonth(calYear, calMonth);
  const offset = firstDayOffset(calYear, calMonth);
  const todayStr = today.toISOString().split('T')[0];

  // Completion rate for this month (only past/today days)
  const passedDays = isCurrentMonth ? today.getDate() : totalDays;
  const completedCount = completedDays.size;
  const completionRate = passedDays > 0 ? Math.round((completedCount / passedDays) * 100) : 0;

  function formatActivityTime(ts: number): string {
    const d = new Date(ts);
    const isToday = d.toDateString() === today.toDateString();
    if (isToday) {
      return `Today, ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    }
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
  }

  function dhikrName(dhikrId: string): string {
    const item = allItems.find((i) => i.id === dhikrId);
    if (!item) return 'Dhikr';
    return item.transliteration || item.arabic || 'Dhikr';
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* Hero */}
      <View style={styles.heroSection}>
        <View style={styles.heroCircle}>
          <Icon name="flame" size={36} color={colors.primary} strokeWidth={1.4} />
          <Text style={styles.heroNumber}>{currentStreak}</Text>
          <Text style={styles.heroLabel}>DAILY STREAK</Text>
        </View>
        <Text style={styles.heroSubtext}>
          {currentStreak > 0
            ? 'You are reaping the fruits of spiritual discipline.'
            : 'Complete a dhikr today and start your streak.'}
        </Text>
      </View>

      {/* Calendar heatmap */}
      <View style={styles.card}>
        <View style={styles.calHeader}>
          <View>
            <Text style={styles.calTitle}>{MONTH_NAMES[calMonth]} {calYear}</Text>
            <Text style={styles.calRate}>Completion Rate: {completionRate}%</Text>
          </View>
          <View style={styles.calNav}>
            <TouchableOpacity onPress={prevMonth} style={styles.calNavBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="chevron-left" size={18} color={colors.primary} strokeWidth={1.8} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={nextMonth}
              style={[styles.calNavBtn, isCurrentMonth && styles.calNavBtnDisabled]}
              disabled={isCurrentMonth}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="chevron-right" size={18} color={isCurrentMonth ? colors.textMuted : colors.primary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Weekday labels */}
        <View style={styles.calGrid}>
          {WEEKDAYS.map((d) => (
            <Text key={d} style={styles.calWeekday}>{d}</Text>
          ))}
        </View>

        {/* Day cells */}
        <View style={styles.calGrid}>
          {Array.from({ length: offset }).map((_, i) => (
            <View key={`empty-${i}`} style={styles.calCell} />
          ))}
          {Array.from({ length: totalDays }).map((_, i) => {
            const dayNum = i + 1;
            const dayStr = `${formatYearMonth(calYear, calMonth)}-${String(dayNum).padStart(2, '0')}`;
            const isCompleted = completedDays.has(dayStr);
            const isToday = dayStr === todayStr;
            const isFuture = isCurrentMonth && dayNum > today.getDate();

            return (
              <View
                key={dayStr}
                style={[
                  styles.calCell,
                  isCompleted && styles.calCellDone,
                  isToday && !isCompleted && styles.calCellToday,
                  isFuture && styles.calCellFuture,
                ]}
              >
                <Text style={[
                  styles.calDayNum,
                  isCompleted && styles.calDayNumDone,
                  isFuture && styles.calDayNumFuture,
                ]}>
                  {dayNum}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Bento stats */}
      <View style={styles.bento}>
        <View style={[styles.bentoCard, styles.bentoLeft]}>
          <Icon name="bar-chart" size={22} color={colors.primary} strokeWidth={1.6} />
          <Text style={styles.bentoLabel}>Longest Streak</Text>
          <Text style={styles.bentoValue}>{longestStreak} Days</Text>
        </View>
        <View style={[styles.bentoCard, styles.bentoRight]}>
          <Icon name="prayer-beads" size={22} color={colors.primary} strokeWidth={1.6} />
          <Text style={styles.bentoLabel}>Total Dhikr</Text>
          <Text style={styles.bentoValue}>{totalDhikrs.toLocaleString('en-US')}</Text>
        </View>
      </View>

      {/* Recent activities */}
      {recentCompletions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.card}>
            {recentCompletions.map((c, idx) => (
              <View key={c.id}>
                {idx > 0 && <View style={styles.sep} />}
                <View style={styles.activityRow}>
                  <View style={styles.activityIcon}>
                    <Icon name="prayer-beads" size={18} color={colors.primary} strokeWidth={1.6} />
                  </View>
                  <View style={styles.activityInfo}>
                    <Text style={styles.activityName} numberOfLines={1}>{dhikrName(c.dhikrId)}</Text>
                    <Text style={styles.activityTime}>{formatActivityTime(c.completedAt)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },

  // ── Hero ─────────────────────────────────────────────────────────
  heroSection: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  heroCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  heroNumber: {
    fontFamily: fontFamily.display,
    fontSize: 48,
    color: colors.primary,
    lineHeight: 54,
  },
  heroLabel: {
    fontFamily: fontFamily.label,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
    textTransform: 'uppercase',
    opacity: 0.7,
  },
  heroSubtext: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 260,
  },

  // ── Card (shared) ─────────────────────────────────────────────────
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(6,95,70,0.05)',
  },

  // ── Calendar ──────────────────────────────────────────────────────
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  calTitle: { fontFamily: fontFamily.display, fontSize: fontSize.lg, color: colors.text },
  calRate: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  calNav: { flexDirection: 'row', gap: 4 },
  calNavBtn: { padding: 4 },
  calNavBtnDisabled: { opacity: 0.3 },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calWeekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingVertical: 4,
  },
  calCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  calCellDone: {
    // inner circle drawn via calDayNum background trick — use a wrapper approach
  },
  calCellToday: {},
  calCellFuture: {},
  calDayNum: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    color: colors.text,
    width: 32,
    height: 32,
    borderRadius: 16,
    textAlign: 'center',
    lineHeight: 32,
    overflow: 'hidden',
  },
  calDayNumDone: {
    backgroundColor: colors.primary,
    color: colors.textInverse,
    fontFamily: fontFamily.label,
  },
  calDayNumFuture: {
    color: colors.textMuted,
    opacity: 0.4,
  },

  // ── Bento stats ───────────────────────────────────────────────────
  bento: { flexDirection: 'row', gap: spacing.md },
  bentoCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(6,95,70,0.05)',
  },
  bentoLeft: {},
  bentoRight: {},
  bentoLabel: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },
  bentoValue: { fontFamily: fontFamily.display, fontSize: fontSize.xl, color: colors.primary },

  // ── Recent activities ─────────────────────────────────────────────
  section: { gap: spacing.sm },
  sectionTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.primary,
    letterSpacing: 0.3,
    paddingHorizontal: 2,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: { flex: 1 },
  activityName: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.md,
    color: colors.text,
  },
  activityTime: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  sep: { height: 1, backgroundColor: colors.separator },
});
