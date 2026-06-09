import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { DhikrItem } from '../types';
import dhikrData from '../data/dhikr-data.json';
import { useAppStore } from '../store/appStore';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';

type RouteProps = RouteProp<RootStackParamList, 'DhikrDisplay'>;

const allItems = dhikrData as DhikrItem[];

const RING_SIZE = 256;
const STROKE_WIDTH = 10;
const RING_RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TAP_INSET = 16;
const TAP_SIZE = RING_SIZE - TAP_INSET * 2;

export default function DhikrDisplayScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProps>();
  const { dhikrId, groupId, sequenceIndex } = route.params;

  const groupItems: DhikrItem[] = groupId
    ? allItems.filter((i) => i.group_id === groupId).sort((a, b) => a.order - b.order)
    : [];

  const [seqIndex, setSeqIndex] = useState(sequenceIndex ?? 0);
  const currentItem: DhikrItem | undefined = groupId
    ? groupItems[seqIndex]
    : allItems.find((i) => i.id === dhikrId);

  const recordCompletion = useAppStore((s) => s.recordCompletion);
  const currentStreak = useAppStore((s) => s.currentStreak);
  const [tapCount, setTapCount] = useState(0);
  const [done, setDone] = useState(false);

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

  const handleItemChange = useCallback((newIndex: number) => {
    setSeqIndex(newIndex);
    setTapCount(0);
    setDone(false);
  }, []);

  if (!currentItem) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>This dhikr is no longer available.</Text>
      </View>
    );
  }

  function handleTap() {
    if (done) return;
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= currentItem!.count) {
      setDone(true);
      recordCompletion(currentItem!.id);
    }
  }

  function handleReset() {
    setTapCount(0);
    setDone(false);
  }

  const progress = currentItem.count > 1 ? Math.min(tapCount / currentItem.count, 1) : (done ? 1 : 0);
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const hasGroup = groupId && groupItems.length > 1;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Group navigation row */}
      {hasGroup && (
        <View style={styles.groupNav}>
          <TouchableOpacity
            style={[styles.navBtn, seqIndex === 0 && styles.navBtnDisabled]}
            onPress={() => seqIndex > 0 && handleItemChange(seqIndex - 1)}
            disabled={seqIndex === 0}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon
              name="chevron-left"
              size={18}
              color={seqIndex === 0 ? colors.textMuted : colors.primary}
              strokeWidth={1.8}
            />
            <Text style={[styles.navBtnTxt, seqIndex === 0 && styles.navBtnTxtDisabled]}>
              Previous
            </Text>
          </TouchableOpacity>

          <View style={styles.groupCenter}>
            <View style={styles.dots}>
              {groupItems.map((_, i) => (
                <View key={i} style={[styles.dot, i === seqIndex && styles.dotActive]} />
              ))}
            </View>
            <Text style={styles.groupCount}>{seqIndex + 1} / {groupItems.length}</Text>
          </View>

          <TouchableOpacity
            style={[styles.navBtn, seqIndex === groupItems.length - 1 && styles.navBtnDisabled]}
            onPress={() => seqIndex < groupItems.length - 1 && handleItemChange(seqIndex + 1)}
            disabled={seqIndex === groupItems.length - 1}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[styles.navBtnTxt, seqIndex === groupItems.length - 1 && styles.navBtnTxtDisabled]}>
              Next
            </Text>
            <Icon
              name="chevron-right"
              size={18}
              color={seqIndex === groupItems.length - 1 ? colors.textMuted : colors.primary}
              strokeWidth={1.8}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* Zikir text card */}
      <View style={styles.textCard}>
        <Text style={styles.arabic}>{currentItem.arabic}</Text>
        <View style={styles.divider} />
        {currentItem.transliteration ? (
          <Text style={styles.translit}>{currentItem.transliteration}</Text>
        ) : null}
        {currentItem.translation_tr ? (
          <Text style={styles.meaning}>"{currentItem.translation_tr}"</Text>
        ) : null}
      </View>

      {/* Ring counter */}
      <View style={styles.ringSection}>
        <TouchableOpacity
          style={styles.ringArea}
          onPress={handleTap}
          activeOpacity={1}
        >
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <G rotation="-90" origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}>
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.primaryLight}
                strokeWidth={STROKE_WIDTH}
                fill="none"
                strokeLinecap="round"
              />
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.primary}
                strokeWidth={STROKE_WIDTH}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            </G>
          </Svg>

          {/* Inner tap zone */}
          <View style={[styles.tapZone, done && styles.tapZoneDone]}>
            {done ? (
              <>
                <Icon name="check-circle" size={44} color={colors.primary} strokeWidth={1.2} />
                <Text style={styles.doneLabel}>Completed</Text>
              </>
            ) : (
              <>
                <Text style={styles.countNum}>{tapCount}</Text>
                {currentItem.count > 1 && (
                  <Text style={styles.countDivider}>/ {currentItem.count}</Text>
                )}
                <View style={styles.dokun}>
                  <Icon name="fingerprint" size={22} color={colors.primary} strokeWidth={1.4} />
                  <Text style={styles.dokunTxt}>TAP</Text>
                </View>
              </>
            )}
          </View>
        </TouchableOpacity>

        {/* Small reset icon button — below ring, never overlaps */}
        {tapCount > 0 && (
          <TouchableOpacity
            style={styles.resetIconBtn}
            onPress={handleReset}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="refresh" size={16} color={colors.primary} strokeWidth={1.8} />
          </TouchableOpacity>
        )}

        {/* Streak badge */}
        {done && currentStreak > 0 && (
          <View style={styles.streakBadge}>
            <Icon name="flame" size={14} color={colors.primary} strokeWidth={1.6} />
            <Text style={styles.streakTxt}>{currentStreak}-day streak continues</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  screenContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  fallbackText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.lg,
    color: colors.textMuted,
    textAlign: 'center',
  },

  // ── Group navigation ─────────────────────────────────────────────
  groupNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  navBtnDisabled: { opacity: 0.3 },
  navBtnTxt: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    color: colors.primary,
  },
  navBtnTxtDisabled: { color: colors.textMuted },
  groupCenter: { alignItems: 'center', gap: 6 },
  groupCount: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary, width: 8, height: 8, borderRadius: 4 },

  // ── Zikir text card ──────────────────────────────────────────────
  textCard: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(6,95,70,0.05)',
  },
  arabic: {
    fontFamily: fontFamily.arabic,
    fontSize: 30,
    lineHeight: 48,
    color: colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  divider: {
    width: 48,
    height: 1,
    backgroundColor: colors.outline,
    opacity: 0.25,
    marginVertical: 2,
  },
  translit: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.lg,
    color: colors.primary,
    textAlign: 'center',
    lineHeight: 26,
  },
  meaning: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    fontStyle: 'italic',
    paddingHorizontal: spacing.sm,
  },

  // ── Ring section ─────────────────────────────────────────────────
  ringSection: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  ringArea: {
    width: RING_SIZE,
    height: RING_SIZE,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapZone: {
    position: 'absolute',
    top: TAP_INSET,
    left: TAP_INSET,
    width: TAP_SIZE,
    height: TAP_SIZE,
    borderRadius: TAP_SIZE / 2,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  tapZoneDone: {
    backgroundColor: colors.primaryLight,
  },
  countNum: {
    fontFamily: fontFamily.display,
    fontSize: 52,
    color: colors.primary,
    lineHeight: 60,
  },
  countDivider: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: -4,
  },
  dokun: {
    alignItems: 'center',
    marginTop: 8,
    gap: 2,
    opacity: 0.55,
  },
  dokunTxt: {
    fontFamily: fontFamily.label,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  doneLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.primary,
    marginTop: spacing.xs,
    letterSpacing: 0.3,
  },

  // ── Small reset icon button ───────────────────────────────────────
  resetIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },

  // ── Streak ───────────────────────────────────────────────────────
  streakBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakTxt: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    color: colors.primary,
  },
});
