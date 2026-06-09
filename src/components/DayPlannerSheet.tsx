import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
} from 'react-native';
import TimePickerModal from './TimePickerModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Crypto from 'expo-crypto';
import { parseDayPlan, firstDhikrIdForCategory, ParsedActivity } from '../services/dayPlannerService';
import { getSavedCity, calculatePrayerTimes, PRAYER_LABELS, PrayerName, PRAYER_ORDER } from '../services/prayerTimeService';
import { insertPlan, getAllPlans } from '../repositories/calendarRepository';
import { reschedulePlans } from '../services/notificationService';
import { useAppStore } from '../store/appStore';
import { CalendarPlan } from '../types';
import { getCategoryMeta } from '../constants/categories';
import { colors, spacing, radius, fontSize } from '../constants/theme';

const { height: SCREEN_H } = Dimensions.get('window');
const SHEET_H = SCREEN_H * 0.82;

interface ConflictWarning {
  activityLabel: string;
  prayerName: string;
  prayerTime: string;
}

interface ActivityRow extends ParsedActivity {
  resolvedTime: Date | null;
  conflict: ConflictWarning | null;
}

interface Props {
  visible: boolean;
  selectedDate: string;  // "YYYY-MM-DD"
  onClose: () => void;
  onPlansAdded: () => void;
}

export default function DayPlannerSheet({ visible, selectedDate, onClose, onPlansAdded }: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SHEET_H)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_, g) => {
        if (g.dy >= 0) dragY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.5) {
          // Snap translateY to current position, reset drag, then animate off-screen
          translateY.setValue(g.dy);
          dragY.setValue(0);
          Animated.timing(translateY, {
            toValue: SHEET_H,
            duration: 220,
            useNativeDriver: true,
          }).start(() => onCloseRef.current());
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 10,
            speed: 20,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
      },
    })
  ).current;

  const [text, setText] = useState('');
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'input' | 'review'>('input');
  const [activePickerIndex, setActivePickerIndex] = useState<number | null>(null);
  const inputRef = useRef<TextInput>(null);

  const loadPlans = useAppStore((s) => s.loadPlans);

  useEffect(() => {
    if (visible) {
      setText('');
      setRows([]);
      setError(null);
      setStep('input');
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
        speed: 18,
      }).start(() => {
        inputRef.current?.focus();
      });
    } else {
      inputRef.current?.blur();
      Animated.timing(translateY, {
        toValue: SHEET_H,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  async function handleParse() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseDayPlan(text.trim());
      if (parsed.length === 0) {
        setError('No activities found. Could you describe your day in a bit more detail?');
        setLoading(false);
        return;
      }

      const city = await getSavedCity();
      const date = new Date(selectedDate + 'T00:00:00');
      const prayerTimes = city ? calculatePrayerTimes(city, date) : null;

      const activityRows: ActivityRow[] = parsed.map((p) => {
        let resolvedTime: Date | null = null;
        if (p.time_24h) {
          const [h, m] = p.time_24h.split(':').map(Number);
          const d = new Date(selectedDate + 'T00:00:00');
          d.setHours(h, m, 0, 0);
          resolvedTime = d;
        }

        const conflict = resolvedTime && prayerTimes
          ? detectConflict(resolvedTime, prayerTimes, p.activity)
          : null;

        return { ...p, resolvedTime, conflict };
      });

      setRows(activityRows);
      setStep('review');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[DayPlanner] error:', msg);
      if (msg === 'GROQ_KEY_MISSING') {
        setError('Groq API key is not set. Fill in the app.json extra.groqApiKey field.');
      } else if (msg === 'GROQ_PARSE_ERROR') {
        setError('Could not process the response. Please try again.');
      } else if (msg.startsWith('GROQ_ERROR:429')) {
        setError('Too many requests. Please wait a moment and try again.');
      } else if (msg.startsWith('GROQ_ERROR:')) {
        setError(`API error: ${msg}`);
      } else {
        setError(`Error: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  }

  function updateTime(index: number, date: Date) {
    setRows((prev) => prev.map((row, i) =>
      i !== index ? row : { ...row, resolvedTime: date }
    ));
    setActivePickerIndex(null);
  }

  function togglePicker(index: number) {
    setActivePickerIndex((prev) => prev === index ? null : index);
  }

  async function handleConfirm() {
    const unresolved = rows.filter((r) => r.resolvedTime === null);
    if (unresolved.length > 0) return;

    const now = Date.now();
    const newPlans: CalendarPlan[] = rows.map((row, i) => {
      const h = row.resolvedTime!.getHours().toString().padStart(2, '0');
      const m = row.resolvedTime!.getMinutes().toString().padStart(2, '0');
      return {
        id: Crypto.randomUUID(),
        date: selectedDate,
        start_time: `${h}:${m}`,
        dhikr_id: firstDhikrIdForCategory(row.category),
        category: row.category,
        title: row.activity,
        recurrence: 'none',
        weekday: null,
        created_at: now + i,
      };
    });

    // Batch insert: all insertPlan calls → single reschedulePlans
    for (const plan of newPlans) {
      insertPlan(plan);
    }
    reschedulePlans(getAllPlans());
    loadPlans();

    onPlansAdded();
    onClose();
  }

  const allResolved = rows.length > 0 && rows.every((r) => r.resolvedTime !== null);
  const hasConflicts = rows.some((r) => r.conflict !== null);

  return (
    <>
      {visible && (
        <Pressable style={styles.backdrop} onPress={onClose} />
      )}
      <Animated.View
        style={[
          styles.sheet,
          {
            transform: [{ translateY: Animated.add(translateY, dragY) }],
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
        pointerEvents={visible ? 'auto' : 'none'}
        {...panResponder.panHandlers}
      >
        <View style={styles.sheetTopBar}>
          <View style={styles.handle} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {step === 'input' ? (
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
              <View style={styles.inputStep}>
                <Text style={styles.title}>Tell Us About Your Day</Text>
                <Text style={styles.subtitle}>
                  What are you doing today? Write freely, we'll take care of the rest.
                </Text>
                <TextInput
                  ref={inputRef}
                  style={styles.textInput}
                  multiline
                  placeholder={'Example: I\'ll go to work at 8am, lunch at noon, come home at 7pm...'}
                  placeholderTextColor={colors.textMuted}
                  value={text}
                  onChangeText={setText}
                  textAlignVertical="top"
                />
                {error && <Text style={styles.errorText}>{error}</Text>}
                <TouchableOpacity
                  style={[styles.primaryBtn, (!text.trim() || loading) && styles.btnDisabled]}
                  onPress={handleParse}
                  disabled={!text.trim() || loading}
                >
                  {loading
                    ? <ActivityIndicator color={colors.textInverse} />
                    : <Text style={styles.primaryBtnTxt}>Plan</Text>
                  }
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          ) : (
            <ScrollView
              style={styles.reviewStep}
              contentContainerStyle={{ paddingBottom: 80 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              <Text style={styles.title}>Confirm Your Plans</Text>
              {hasConflicts && (
                <View style={styles.conflictBanner}>
                  <Text style={styles.conflictBannerTxt}>
                    Some plans overlap with prayer times — you'll see them below.
                  </Text>
                </View>
              )}
              {rows.map((row, i) => {
                const cat = getCategoryMeta(row.category);
                return (
                  <View key={i} style={styles.activityRow}>
                    <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                    <View style={styles.activityBody}>
                      <Text style={styles.activityName}>{row.activity}</Text>
                      <Text style={styles.activityCat}>{cat.label_tr}</Text>
                      {row.conflict && (
                        <Text style={styles.conflictText}>
                          ⚠ {row.conflict.prayerName} prayer is at {row.conflict.prayerTime}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={[styles.timeBtn, !row.resolvedTime && styles.timeBtnEmpty]}
                      onPress={() => togglePicker(i)}
                    >
                      <Text style={[styles.timeBtnTxt, !row.resolvedTime && styles.timeBtnTxtEmpty]}>
                        {row.resolvedTime
                          ? `${row.resolvedTime.getHours().toString().padStart(2,'0')}:${row.resolvedTime.getMinutes().toString().padStart(2,'0')}`
                          : 'Time?'
                        }
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}

              <TouchableOpacity
                style={[styles.primaryBtn, !allResolved && styles.btnDisabled, { marginTop: spacing.lg }]}
                onPress={handleConfirm}
                disabled={!allResolved}
              >
                <Text style={styles.primaryBtnTxt}>
                  {allResolved ? `Set ${rows.length} Alarm${rows.length !== 1 ? 's' : ''}` : 'Fill in all times'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.backBtn} onPress={() => setStep('input')}>
                <Text style={styles.backBtnTxt}>← Edit</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </Animated.View>

      <TimePickerModal
        visible={activePickerIndex !== null}
        value={
          activePickerIndex !== null && rows[activePickerIndex]?.resolvedTime
            ? rows[activePickerIndex].resolvedTime!
            : new Date()
        }
        onConfirm={(date) => {
          if (activePickerIndex !== null) updateTime(activePickerIndex, date);
        }}
        onCancel={() => setActivePickerIndex(null)}
      />
    </>
  );
}

const CONFLICT_THRESHOLD_MS = 15 * 60 * 1000; // 15 dakika

function detectConflict(
  activityTime: Date,
  prayerTimes: ReturnType<typeof calculatePrayerTimes>,
  activityLabel: string,
): ConflictWarning | null {
  for (const name of PRAYER_ORDER) {
    const pt = prayerTimes[name as PrayerName];
    if (!pt) continue;
    const diff = Math.abs(activityTime.getTime() - pt.getTime());
    if (diff <= CONFLICT_THRESHOLD_MS) {
      return {
        activityLabel,
        prayerName: PRAYER_LABELS[name as PrayerName],
        prayerTime: pt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      };
    }
  }
  return null;
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 10,
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SHEET_H,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    zIndex: 11,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 16,
  },
  sheetTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    position: 'relative',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  inputStep: { flex: 1 },
  reviewStep: { flex: 1 },
  title: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.md },
  textInput: {
    flex: 1,
    maxHeight: 200,
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: fontSize.sm, marginBottom: spacing.sm },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnDisabled: { backgroundColor: colors.textMuted },
  primaryBtnTxt: { color: colors.textInverse, fontWeight: '700', fontSize: fontSize.md },
  conflictBanner: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  conflictBannerTxt: { color: colors.warningText, fontSize: fontSize.sm },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  activityBody: { flex: 1 },
  activityName: { fontSize: fontSize.md, fontWeight: '500', color: colors.text },
  activityCat: { fontSize: fontSize.xs, color: colors.textMuted },
  conflictText: { fontSize: fontSize.xs, color: colors.warningText, marginTop: 2 },
  timeBtn: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  timeBtnEmpty: { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
  timeBtnTxt: { fontSize: fontSize.sm, fontWeight: '700', color: colors.primary },
  timeBtnTxtEmpty: { color: colors.warningText },
  backBtn: { alignItems: 'center', marginTop: spacing.md },
  backBtnTxt: { color: colors.textMuted, fontSize: fontSize.sm },
});
