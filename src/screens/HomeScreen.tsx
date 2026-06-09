import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import DayPlannerSheet from '../components/DayPlannerSheet';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, TabParamList } from '../../App';
import { useAppStore } from '../store/appStore';
import {
  getSavedCity,
  calculatePrayerTimes,
  getNextPrayer,
  formatTime,
  formatCountdown,
  PRAYER_ORDER,
  PRAYER_LABELS,
  DailyPrayerTimes,
  City,
} from '../services/prayerTimeService';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Home'>,
  StackNavigationProp<RootStackParamList>
>;

const DAILY_AYAH = {
  arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
  meaning: '"Verily, in the remembrance of Allah do hearts find rest."',
  source: 'Ra\'d 13:28',
};

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const dailyDhikr = useAppStore((s) => s.dailyDhikr);

  const [city, setCity] = useState<City | null>(null);
  const [prayerTimes, setPrayerTimes] = useState<DailyPrayerTimes | null>(null);
  const [now, setNow] = useState(new Date());
  const [plannerVisible, setPlannerVisible] = useState(false);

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

  function todayStr() {
    return new Date().toISOString().split('T')[0];
  }

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const msToMidnight = () => {
      const n = new Date();
      const midnight = new Date(n);
      midnight.setHours(24, 0, 0, 0);
      return midnight.getTime() - n.getTime();
    };
    const id = setTimeout(() => {
      if (city) setPrayerTimes(calculatePrayerTimes(city));
    }, msToMidnight());
    return () => clearTimeout(id);
  }, [city]);

  useFocusEffect(
    useCallback(() => {
      getSavedCity().then((saved) => {
        if (!saved) return;
        setCity(saved);
        setPrayerTimes(calculatePrayerTimes(saved));
      });
    }, [])
  );

  const nextPrayer = prayerTimes ? getNextPrayer(prayerTimes, now) : null;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Namaz Vakitleri ─────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>PRAYER TIMES</Text>
            <TouchableOpacity
              style={styles.cityChip}
              onPress={() => navigation.navigate('CityPicker')}
            >
              <Icon name="map-pin" size={12} color={colors.textSecondary} strokeWidth={1.8} />
              <Text style={styles.cityChipTxt}>{city ? city.name : 'Select city'}</Text>
            </TouchableOpacity>
          </View>

          {!city ? (
            <TouchableOpacity style={styles.cityPromptBtn} onPress={() => navigation.navigate('CityPicker')}>
              <Text style={styles.cityPromptTxt}>Select your city →</Text>
            </TouchableOpacity>
          ) : !prayerTimes ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} />
          ) : (
            <>
              <View style={styles.prayerRow}>
                {PRAYER_ORDER.map((name) => {
                  const isNext = name === nextPrayer;
                  return (
                    <View key={name} style={styles.prayerCell}>
                      <Text style={styles.prayerName}>{PRAYER_LABELS[name]}</Text>
                      {isNext ? (
                        <View style={styles.prayerActiveBadge}>
                          <Text style={styles.prayerTimeActive}>{formatTime(prayerTimes[name])}</Text>
                        </View>
                      ) : (
                        <Text style={styles.prayerTime}>{formatTime(prayerTimes[name])}</Text>
                      )}
                    </View>
                  );
                })}
              </View>
              {nextPrayer && (
                <View style={styles.countdownRow}>
                  <Icon name="clock" size={14} color={colors.primaryDark} strokeWidth={1.8} />
                  <Text style={styles.countdownTxt}>
                    <Text style={styles.countdownBold}>{formatCountdown(prayerTimes[nextPrayer], now)}</Text>
                    {' '}until {PRAYER_LABELS[nextPrayer]}
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* ── Plan Your Day ────────────────────────────────── */}
        <TouchableOpacity
          style={styles.plannerCard}
          onPress={() => setPlannerVisible(true)}
          activeOpacity={0.85}
        >
          <View style={styles.plannerIconBox}>
            <Icon name="calendar" size={28} color="#d97706" strokeWidth={1.5} />
          </View>
          <View style={styles.plannerBody}>
            <Text style={styles.plannerTitle}>Plan Your Day</Text>
            <Text style={styles.plannerDesc}>
              What are you doing today? Write it{'\n'}down and we'll set up your dhikr reminders.
            </Text>
          </View>
          <Text style={styles.plannerArrow}>→</Text>
        </TouchableOpacity>

        {/* ── Daily Dhikr ──────────────────────────────────── */}
        {dailyDhikr && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>DAILY DHIKR</Text>
            <Text style={styles.arabicText}>{dailyDhikr.arabic}</Text>
            {dailyDhikr.transliteration ? (
              <Text style={styles.translit}>"{dailyDhikr.transliteration}"</Text>
            ) : null}
            {dailyDhikr.translation_tr ? (
              <Text style={styles.meaning}>{dailyDhikr.translation_tr}</Text>
            ) : null}
            <TouchableOpacity
              style={styles.dhikrBtn}
              onPress={() => navigation.navigate('DhikrDisplay', {
                category: dailyDhikr.category,
                dhikrId: dailyDhikr.id,
                groupId: dailyDhikr.group_id ?? null,
                sequenceIndex: 0,
              })}
              activeOpacity={0.85}
            >
              <Icon name="play-circle" size={18} color={colors.textInverse} strokeWidth={1.8} />
              <Text style={styles.dhikrBtnTxt}>Start Dhikr</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Daily Verse ──────────────────────────────────── */}
        <View style={styles.ayahCard}>
          <Text style={styles.ayahLabel}>DAILY VERSE</Text>
          <Text style={styles.ayahArabic}>{DAILY_AYAH.arabic}</Text>
          <Text style={styles.ayahMeaning}>{DAILY_AYAH.meaning}</Text>
          <Text style={styles.ayahSource}>{DAILY_AYAH.source}</Text>
        </View>
      </ScrollView>

      <DayPlannerSheet
        visible={plannerVisible}
        selectedDate={todayStr()}
        onClose={() => setPlannerVisible(false)}
        onPlansAdded={() => setPlannerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },

  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLow,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  cityChipTxt: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  cityPromptBtn: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  cityPromptTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.primary,
  },
  prayerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  prayerCell: { alignItems: 'center', flex: 1 },
  prayerName: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: 6,
  },
  prayerTime: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    color: colors.text,
  },
  prayerActiveBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  prayerTimeActive: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.sm,
    color: colors.textInverse,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  countdownTxt: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.primaryDark,
    flex: 1,
  },
  countdownBold: {
    fontFamily: fontFamily.bold,
    color: colors.primary,
  },

  plannerCard: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  plannerIconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: '#fff8e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plannerBody: { flex: 1 },
  plannerTitle: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.lg,
    color: colors.text,
    marginBottom: 4,
  },
  plannerDesc: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 18,
  },
  plannerArrow: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },

  arabicText: {
    fontFamily: fontFamily.arabic,
    fontSize: 28,
    color: colors.text,
    textAlign: 'right',
    lineHeight: 48,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  translit: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: spacing.xs,
  },
  meaning: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  dhikrBtn: {
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.xs,
  },
  dhikrBtnTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.textInverse,
    letterSpacing: 0.5,
  },

  ayahCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    minHeight: 160,
    justifyContent: 'flex-end',
  },
  ayahLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.primaryLight,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  ayahArabic: {
    fontFamily: fontFamily.arabic,
    fontSize: 20,
    color: colors.textInverse,
    textAlign: 'right',
    lineHeight: 36,
    opacity: 0.9,
  },
  ayahMeaning: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.lg,
    color: colors.textInverse,
    lineHeight: 26,
  },
  ayahSource: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.primaryLight,
    opacity: 0.8,
  },
});
