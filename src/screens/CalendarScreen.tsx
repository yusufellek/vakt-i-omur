import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
// Animated & PanResponder used for SwipeableRow below
import { Calendar, LocaleConfig } from 'react-native-calendars';

LocaleConfig.locales['en'] = {
  monthNames: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  monthNamesShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  dayNames: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
  dayNamesShort: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
};
LocaleConfig.defaultLocale = 'en';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, TabParamList } from '../../App';
import { getPlansForDay, getDaysWithPlans } from '../repositories/calendarRepository';
import { getCompletedDaysInMonth, getCompletedDhikrCountForDate } from '../repositories/dhikrRepository';
import { useAppStore } from '../store/appStore';
import { CalendarPlan } from '../types';
import { getCategoryMeta } from '../constants/categories';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import AddIbadetSheet from '../components/AddIbadetSheet';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'CalendarTab'>,
  StackNavigationProp<RootStackParamList>
>;

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function formatDisplayDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDate();
  const month = d.toLocaleDateString('en-US', { month: 'long' });
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${day} ${cap(month)} ${cap(weekday)}`;
}

// ── SwipeableRow ─────────────────────────────────────────
const SWIPE_THRESHOLD = -80;
const DELETE_WIDTH = 80;

function SwipeableRow({
  children,
  onDelete,
  onPress,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  onPress: () => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const onDeleteRef = useRef(onDelete);
  useEffect(() => { onDeleteRef.current = onDelete; }, [onDelete]);

  function snapOpen() {
    isOpen.current = true;
    Animated.spring(translateX, { toValue: -DELETE_WIDTH, useNativeDriver: true, bounciness: 0 }).start();
  }

  function snapClose() {
    isOpen.current = false;
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => {
        // When open, catch right swipe; when closed, catch left swipe
        if (isOpen.current) return g.dx < -5 || g.dx > 5;
        return Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 2.5;
      },
      onPanResponderMove: (_, g) => {
        const base = isOpen.current ? -DELETE_WIDTH : 0;
        const next = base + g.dx;
        translateX.setValue(Math.min(0, Math.max(next, -DELETE_WIDTH - 10)));
      },
      onPanResponderRelease: (_, g) => {
        if (isOpen.current) {
          // When open: close if swiped right, otherwise stay open
          g.dx > 20 ? snapClose() : snapOpen();
        } else {
          // When closed: open if swiped left far enough
          g.dx < SWIPE_THRESHOLD ? snapOpen() : snapClose();
        }
      },
      // Terminate: reset only when closed — leave open so Delete can be tapped
      onPanResponderTerminate: () => {
        if (!isOpen.current) snapClose();
      },
    })
  ).current;

  function handleDelete() {
    snapClose();
    onDeleteRef.current();
  }

  return (
    <View style={swipeStyles.container}>
      <View style={swipeStyles.deleteZone}>
        <TouchableOpacity style={swipeStyles.deleteBtn} onPress={handleDelete}>
          <Text style={swipeStyles.deleteTxt}>Delete</Text>
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX }] }} {...panResponder.panHandlers}>
        <TouchableOpacity onPress={() => { if (isOpen.current) { snapClose(); } else { onPress(); } }} activeOpacity={0.85}>
          {children}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const swipeStyles = StyleSheet.create({
  container: { overflow: 'hidden' },
  deleteZone: {
    position: 'absolute', right: 0, top: 0, bottom: 0, width: DELETE_WIDTH,
    justifyContent: 'center', alignItems: 'center', backgroundColor: colors.danger,
    borderRadius: radius.md,
  },
  deleteBtn: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  deleteTxt: { color: '#fff', fontFamily: fontFamily.bold, fontSize: fontSize.sm }, // "Delete" rendered by swipe zone
});

// ── CalendarScreen ───────────────────────────────────────
export default function CalendarScreen() {
  const navigation = useNavigation<Nav>();
  const deletePlan = useAppStore((s) => s.deletePlan);

  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [currentMonth, setCurrentMonth] = useState(() => todayStr().slice(0, 7));
  const [dayPlans, setDayPlans] = useState<CalendarPlan[]>([]);
  const [markedDates, setMarkedDates] = useState<Record<string, object>>({});
  const [completedCount, setCompletedCount] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);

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
      title: 'Vakt-i Ömür',
    });
  }, [navigation]);

  function buildMarked(completedDays: string[], plannedDays: string[], selected: string) {
    const marks: Record<string, object> = {};
    for (const day of completedDays) {
      marks[day] = { ...marks[day], marked: true, dotColor: colors.primary };
    }
    marks[selected] = { ...marks[selected], selected: true, selectedColor: colors.primary };
    return marks;
  }

  function refreshMonth(month: string, selected: string) {
    const completedDays = getCompletedDaysInMonth(month);
    const plannedDays = getDaysWithPlans(month);
    setMarkedDates(buildMarked(completedDays, plannedDays, selected));
  }

  function refreshDay(date: string) {
    setDayPlans(getPlansForDay(date));
    setCompletedCount(getCompletedDhikrCountForDate(date));
  }

  useFocusEffect(
    useCallback(() => {
      refreshMonth(currentMonth, selectedDate);
      refreshDay(selectedDate);
    }, [currentMonth, selectedDate])
  );

  useEffect(() => { refreshMonth(currentMonth, selectedDate); }, [currentMonth]);
  useEffect(() => { refreshDay(selectedDate); }, [selectedDate]);

  function handleDayPress(day: { dateString: string }) {
    setSelectedDate(day.dateString);
  }

  function handleDelete(plan: CalendarPlan) {
    const label = plan.recurrence === 'none' ? 'this plan' : 'this recurring plan (from all days)';
    const { Alert } = require('react-native');
    Alert.alert('Delete', `Are you sure you want to delete ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          deletePlan(plan.id);
          refreshDay(selectedDate);
          refreshMonth(currentMonth, selectedDate);
        },
      },
    ]);
  }

  const isToday = selectedDate === todayStr();
  const progress = dayPlans.length > 0 ? Math.min(completedCount / dayPlans.length, 1) : 0;

  return (
    <View style={styles.container}>
      <FlatList
        data={dayPlans}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Calendar in white card */}
            <View style={styles.calendarCard}>
              <Calendar
                current={selectedDate}
                firstDay={1}
                onDayPress={handleDayPress}
                onMonthChange={(m) => setCurrentMonth(`${m.year}-${String(m.month).padStart(2, '0')}`)}
                markedDates={markedDates}
                theme={{
                  todayTextColor: colors.primary,
                  selectedDayBackgroundColor: colors.primary,
                  dotColor: colors.primary,
                  arrowColor: colors.primary,
                  monthTextColor: colors.text,
                  textDayFontSize: fontSize.md,
                  textMonthFontSize: fontSize.md,
                  textDayHeaderFontSize: fontSize.xs,
                  calendarBackground: 'transparent',
                  dayTextColor: colors.text,
                  textDisabledColor: colors.textMuted,
                  textDayFontFamily: fontFamily.body,
                  textMonthFontFamily: fontFamily.label,
                  textDayHeaderFontFamily: fontFamily.label,
                }}
              />
            </View>

            {/* Day header */}
            <View style={styles.dayHeader}>
              <Text style={styles.dayTitle}>{formatDisplayDate(selectedDate)}</Text>
              {isToday && (
                <View style={styles.todayBadge}>
                  <Text style={styles.todayBadgeTxt}>TODAY</Text>
                </View>
              )}
            </View>

            {/* Progress */}
            {dayPlans.length > 0 && (
              <View style={styles.progressSection}>
                <View style={styles.progressLabelRow}>
                  <Text style={styles.progressLabel}>Completion Rate</Text>
                  <Text style={styles.progressCount}>{completedCount} / {dayPlans.length} dhikr completed</Text>
                </View>
                <View style={styles.progressBg}>
                  <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                </View>
              </View>
            )}

            {dayPlans.length === 0 && (
              <View style={styles.empty}>
                <Text style={styles.emptyTxt}>No plans for this day.</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item, index }) => {
          const cat = getCategoryMeta(item.category);
          const isLast = index === dayPlans.length - 1;
          return (
            <View style={styles.timelineRow}>
              {/* Left timeline */}
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, { backgroundColor: cat.color }]} />
                {!isLast && <View style={styles.timelineLine} />}
              </View>

              {/* Plan card */}
              <View style={styles.timelineCard}>
                <SwipeableRow
                  onDelete={() => handleDelete(item)}
                  onPress={() => navigation.navigate('AddPlan', { plan: item })}
                >
                  <View style={styles.planCard}>
                    <Text style={styles.planTime}>{item.start_time}</Text>
                    <Text style={styles.planTitle}>{item.title}</Text>
                    <View style={styles.planCatRow}>
                      <View style={[styles.planCatDot, { backgroundColor: cat.color }]} />
                      <Text style={styles.planCatLabel}>{cat.label_tr}</Text>
                      {item.recurrence !== 'none' && (
                        <Text style={styles.planRecurrence}>
                          {item.recurrence === 'daily' ? '↻ Every day' : '↻ Every week'}
                        </Text>
                      )}
                    </View>
                  </View>
                </SwipeableRow>
              </View>
            </View>
          );
        }}
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setSheetVisible(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

      <AddIbadetSheet
        visible={sheetVisible}
        selectedDate={selectedDate}
        onClose={() => setSheetVisible(false)}
        onPlanAdded={() => {
          refreshDay(selectedDate);
          refreshMonth(currentMonth, selectedDate);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  listContent: { paddingBottom: 100 },

  calendarCard: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    margin: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    overflow: 'hidden',
  },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  dayTitle: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xxl,
    color: colors.text,
    flex: 1,
  },
  todayBadge: {
    backgroundColor: colors.surfaceLow,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  todayBadgeTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    letterSpacing: 1,
  },

  progressSection: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: 8,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  progressCount: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  progressBg: {
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },

  empty: { padding: spacing.xl, alignItems: 'center' },
  emptyTxt: {
    fontFamily: fontFamily.body,
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },

  timelineRow: {
    flexDirection: 'row',
    paddingLeft: spacing.md,
    paddingRight: spacing.md,
    marginBottom: spacing.sm,
  },
  timelineLeft: {
    width: 24,
    alignItems: 'center',
    paddingTop: 16,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    zIndex: 1,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 4,
  },
  timelineCard: { flex: 1, marginLeft: spacing.sm },

  planCard: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  planTime: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: 4,
  },
  planTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.text,
    marginBottom: 6,
  },
  planCatRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  planCatDot: { width: 8, height: 8, borderRadius: 4 },
  planCatLabel: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  planRecurrence: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.primary,
    marginLeft: spacing.xs,
  },

  fab: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  fabIcon: {
    fontSize: 28,
    color: colors.textInverse,
    lineHeight: 32,
    fontWeight: '300',
  },
});
