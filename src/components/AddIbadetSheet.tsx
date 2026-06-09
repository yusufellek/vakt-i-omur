import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import TimePickerModal from './TimePickerModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/appStore';
import { CalendarPlan, DhikrCategory, DhikrItem } from '../types';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from './Icon';
import dhikrData from '../data/dhikr-data.json';

const { height: SCREEN_H } = Dimensions.get('window');
const SHEET_H = SCREEN_H * 0.82;

const allDhikrs = dhikrData as DhikrItem[];

const CATEGORIES: { label: string; category: DhikrCategory }[] = [
  { label: 'Obligatory Worship', category: 'prayer'    },
  { label: 'Daily Sunnah',       category: 'waking'    },
  { label: 'Personal Wird',      category: 'work_task' },
];

function firstDhikrIdForCategory(category: DhikrCategory): string {
  return allDhikrs.find((d) => d.category === category)?.id ?? `${category}-1`;
}

interface Props {
  visible: boolean;
  selectedDate: string;
  onClose: () => void;
  onPlanAdded: () => void;
}

export default function AddIbadetSheet({ visible, selectedDate, onClose, onPlanAdded }: Props) {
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

  const addPlan = useAppStore((s) => s.addPlan);

  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DhikrCategory>('prayer');
  const [time, setTime] = useState<Date>(() => {
    const d = new Date(); d.setHours(5, 30, 0, 0); return d;
  });
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setSelectedCategory('prayer');
      setShowTimePicker(false);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
        speed: 18,
      }).start();
    } else {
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
      onCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  function formatTime(d: Date): string {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function handleSave() {
    const plan: CalendarPlan = {
      id: `plan-${Date.now()}`,
      date: null,
      start_time: formatTime(time),
      dhikr_id: firstDhikrIdForCategory(selectedCategory),
      category: selectedCategory,
      title: title.trim() || (CATEGORIES.find((c) => c.category === selectedCategory)?.label ?? 'Dhikr'),
      recurrence: 'daily',
      weekday: null,
      created_at: Date.now(),
    };
    addPlan(plan);
    onPlanAdded();
    onCloseRef.current();
  }

  return (
    <>
      {visible && (
        <Pressable style={styles.backdrop} onPress={() => onCloseRef.current()} />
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
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>Add New Worship</Text>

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

            {/* Category chips */}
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

            {/* Time */}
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

            {/* Reminder */}
            <View style={styles.reminderCard}>
              <View style={styles.reminderLeft}>
                <View style={styles.reminderIconWrap}>
                  <Icon name="bell" size={18} color={colors.primary} strokeWidth={1.6} />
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

            {/* Save */}
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
              <Text style={styles.primaryBtnTxt}>Add to My Plan</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </>
  );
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
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },

  content: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },

  field: { gap: spacing.xs },
  fieldLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    paddingHorizontal: 2,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontFamily: fontFamily.label, fontSize: fontSize.sm, color: colors.textSecondary },
  chipTxtActive: { color: colors.textInverse },

  bentoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bentoLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bentoLabelTxt: { fontFamily: fontFamily.label, fontSize: fontSize.sm, color: colors.textSecondary },
  bentoValueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoValue: { fontFamily: fontFamily.display, fontSize: fontSize.xxl, color: colors.primary },

  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reminderLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  reminderIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTitle: { fontFamily: fontFamily.label, fontSize: fontSize.md, color: colors.text },
  reminderSub: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },

  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  primaryBtnTxt: { color: colors.textInverse, fontWeight: '700', fontSize: fontSize.md },
});
