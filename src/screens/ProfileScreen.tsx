import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { signOut } from 'firebase/auth';
import { RootStackParamList, TabParamList } from '../../App';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { auth } from '../config/firebase';
import { getCompletedDaysInMonth } from '../repositories/dhikrRepository';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon, { IconName } from '../components/Icon';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Profile'>,
  StackNavigationProp<RootStackParamList>
>;

function getWeekDays(): { label: string; dateStr: string }[] {
  const today = new Date();
  // Find Monday of current week
  const monday = new Date(today);
  const dow = (today.getDay() + 6) % 7; // 0=Mon
  monday.setDate(today.getDate() - dow);
  monday.setHours(0, 0, 0, 0);
  return WEEKDAY_LABELS.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    return { label, dateStr };
  });
}

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);
  const notificationsEnabled = useAppStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const currentStreak = useAppStore((s) => s.currentStreak);
  const refreshStats = useAppStore((s) => s.refreshStats);
  const [helpExpanded, setHelpExpanded] = useState(false);
  const [weekCompletedDays, setWeekCompletedDays] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      refreshStats();
      const weeks = getWeekDays();
      const months = new Set(weeks.map((wd) => wd.dateStr.slice(0, 7)));
      const allDays: string[] = [];
      for (const ym of months) {
        allDays.push(...getCompletedDaysInMonth(ym));
      }
      setWeekCompletedDays(new Set(allDays));
    }, [refreshStats])
  );

  const weekDays = getWeekDays();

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

  async function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut(auth);
          } catch {
            Alert.alert('Error', 'Could not sign out.');
          }
        },
      },
    ]);
  }

  const letter = ((user?.displayName ?? user?.email ?? '?')[0] ?? '?').toUpperCase();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{letter}</Text>
          </View>
          <TouchableOpacity
            style={styles.editBadge}
            onPress={() => navigation.navigate('ChangeName')}
          >
            <Icon name="pencil" size={12} color={colors.textInverse} strokeWidth={1.8} />
          </TouchableOpacity>
        </View>
        <Text style={styles.displayName}>{user?.displayName ?? 'Unnamed'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
      </View>

      {/* Streak card */}
      <TouchableOpacity
        style={styles.streakCard}
        onPress={() => navigation.navigate('Streak')}
        activeOpacity={0.85}
      >
        <View style={styles.streakTop}>
          <Icon name="flame" size={28} color={colors.textInverse} strokeWidth={1.4} />
          <Text style={styles.streakNum}>{currentStreak}</Text>
        </View>
        <Text style={styles.streakTitle}>Daily Streak</Text>
        <Text style={styles.streakSubtitle}>Spiritual Growth</Text>
        <View style={styles.weekRow}>
          {weekDays.map((wd) => {
            const done = weekCompletedDays.has(wd.dateStr);
            return (
              <View key={wd.dateStr} style={styles.weekDayCol}>
                <View style={[styles.weekDot, done && styles.weekDotDone]}>
                  {done && <Icon name="check" size={12} color={colors.primary} strokeWidth={2.5} />}
                </View>
                <Text style={styles.weekDayLabel}>{wd.label}</Text>
              </View>
            );
          })}
        </View>
      </TouchableOpacity>

      {/* My Schedule */}
      <TouchableOpacity
        style={styles.scheduleCard}
        onPress={() => navigation.navigate('Schedule')}
        activeOpacity={0.85}
      >
        <View style={styles.scheduleLeft}>
          <View style={styles.scheduleIconWrap}>
            <Icon name="calendar" size={22} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View>
            <Text style={styles.scheduleTitle}>My Schedule</Text>
            <Text style={styles.scheduleSub}>View your daily and weekly plans</Text>
          </View>
        </View>
        <Icon name="chevron-right" size={18} color={colors.textMuted} strokeWidth={1.8} />
      </TouchableOpacity>

      {/* Hesap */}
      <Text style={styles.sectionHeader}>Account</Text>
      <View style={styles.card}>
        <RowItem
          iconName="user"
          label="Update Name"
          value={user?.displayName ?? undefined}
          onPress={() => navigation.navigate('ChangeName')}
        />
        <View style={styles.sep} />
        <RowItem
          iconName="lock"
          label="Change Password"
          onPress={() => navigation.navigate('ChangePassword')}
        />
      </View>

      {/* Ayarlar */}
      <Text style={styles.sectionHeader}>Settings</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={styles.rowIconWrap}>
              <Icon name="bell" size={18} color={colors.textSecondary} strokeWidth={1.6} />
            </View>
            <Text style={styles.rowLabel}>Notifications</Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.background}
          />
        </View>
        <View style={styles.sep} />
        <RowItem
          iconName="map-pin"
          label="Prayer City"
          onPress={() => navigation.navigate('CityPicker')}
        />
        <View style={styles.sep} />
        <View style={[styles.row, { opacity: 0.55 }]}>
          <View style={styles.rowLeft}>
            <View style={styles.rowIconWrap}>
              <Icon name="moon" size={18} color={colors.textSecondary} strokeWidth={1.6} />
            </View>
            <Text style={styles.rowLabel}>Dark Mode</Text>
          </View>
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonTxt}>Coming Soon</Text>
          </View>
        </View>
      </View>

      {/* Help */}
      <Text style={styles.sectionHeader}>Help</Text>
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.row}
          onPress={() => setHelpExpanded((v) => !v)}
          activeOpacity={0.7}
        >
          <View style={styles.rowLeft}>
            <View style={styles.rowIconWrap}>
              <Icon name="help-circle" size={18} color={colors.textSecondary} strokeWidth={1.6} />
            </View>
            <Text style={styles.rowLabel}>Frequently Asked Questions</Text>
          </View>
          <Icon
            name={helpExpanded ? 'chevron-down' : 'chevron-right'}
            size={18}
            color={colors.textMuted}
            strokeWidth={1.8}
          />
        </TouchableOpacity>

        {helpExpanded && (
          <View style={styles.faqBody}>
            <FaqItem
              q="How do dhikr alarms work?"
              a="A notification is automatically set for every plan you add to the calendar. Make sure you have allowed notifications."
            />
            <FaqItem
              q="What does Plan Your Day do?"
              a="Write your day plan freely; the AI converts your activities into dhikr categories and creates plans on the calendar."
            />
            <FaqItem
              q="Where is my data stored?"
              a="Plans and completions are stored locally on your device. Account information is securely kept in Firebase."
            />
          </View>
        )}

        <View style={styles.sep} />
        <RowItem
          iconName="mail"
          label="Contact"
          onPress={() => {}}
        />
      </View>

      {/* Sign Out */}
      <TouchableOpacity
        style={styles.signOutBtn}
        onPress={handleSignOut}
        activeOpacity={0.85}
      >
        <Icon name="log-out" size={18} color={colors.danger} strokeWidth={1.8} />
        <Text style={styles.signOutTxt}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={styles.version}>Vakt-i Ömür v1.0</Text>
    </ScrollView>
  );
}

function RowItem({
  iconName,
  label,
  value,
  onPress,
}: {
  iconName: IconName;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.rowLeft}>
        <View style={styles.rowIconWrap}>
          <Icon name={iconName} size={18} color={colors.textSecondary} strokeWidth={1.6} />
        </View>
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      {value ? (
        <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>
      ) : (
        <Icon name="chevron-right" size={18} color={colors.textMuted} strokeWidth={1.8} />
      )}
    </TouchableOpacity>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <View style={styles.faqItem}>
      <Text style={styles.faqQ}>{q}</Text>
      <Text style={styles.faqA}>{a}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { paddingBottom: spacing.xxl },

  avatarSection: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    color: colors.textInverse,
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  displayName: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    color: colors.text,
    marginTop: spacing.xs,
  },
  email: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },

  streakCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    marginHorizontal: spacing.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  streakTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  streakNum: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    color: colors.textInverse,
    lineHeight: 46,
  },
  streakTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.textInverse,
    opacity: 0.9,
  },
  streakSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textInverse,
    opacity: 0.6,
    marginBottom: spacing.sm,
  },
  weekRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  weekDayCol: {
    alignItems: 'center',
    gap: 4,
  },
  weekDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDotDone: {
    backgroundColor: colors.textInverse,
    borderColor: colors.textInverse,
  },
  weekDayLabel: {
    fontFamily: fontFamily.label,
    fontSize: 9,
    color: colors.textInverse,
    opacity: 0.6,
  },

  scheduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    marginHorizontal: spacing.md,
    padding: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  scheduleLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  scheduleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.text,
  },
  scheduleSub: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },

  sectionHeader: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.primary,
    letterSpacing: 0.3,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    marginHorizontal: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 15,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  rowIconWrap: { width: 22, alignItems: 'center' },
  rowLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.md,
    color: colors.text,
  },
  rowValue: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    maxWidth: 140,
    textAlign: 'right',
  },
  sep: { height: 1, backgroundColor: colors.separator, marginLeft: spacing.md + 22 + spacing.md },

  comingSoonBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  comingSoonTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.primary,
  },

  faqBody: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  faqItem: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.separator },
  faqQ: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.text,
    marginBottom: 4,
  },
  faqA: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 56,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.danger,
    marginHorizontal: spacing.md,
    marginTop: spacing.xl,
  },
  signOutTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.danger,
  },

  version: {
    fontFamily: fontFamily.body,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: spacing.lg,
  },
});
