import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { insertDefaultSchedules } from '../database';
import { DEFAULT_SCHEDULES } from '../constants/defaultSchedules';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import { useAppStore } from '../store/appStore';
import Icon, { IconName } from '../components/Icon';

type Nav = StackNavigationProp<RootStackParamList, 'Onboarding'>;

async function completeOnboarding(nav: Nav) {
  insertDefaultSchedules();
  await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
  useAppStore.getState().setHasOnboarded(true);
  nav.replace('Tabs');
}

const FEATURES: { iconName: IconName; title: string; desc: string }[] = [
  {
    iconName: 'bell',
    title: 'Dhikr reminders at the right time',
    desc: 'Gentle alerts to nourish your soul.',
  },
  {
    iconName: 'book-open',
    title: '65 dhikrs from Al-Adhkar',
    desc: 'Ancient supplications and authentic wirds.',
  },
  {
    iconName: 'bar-chart',
    title: 'Complete and track every day',
    desc: 'Visualize your consistency.',
  },
];

export default function OnboardingScreen() {
  const navigation = useNavigation<Nav>();
  const [denied, setDenied] = useState(false);

  async function handleAllow() {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status === 'granted') {
      await completeOnboarding(navigation);
    } else {
      setDenied(true);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.appName}>Vakt-i Ömür</Text>
          <Text style={styles.label}>YOUR SPIRITUAL JOURNEY</Text>
        </View>

        {/* Feature rows */}
        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <Icon name={f.iconName} size={22} color={colors.primary} strokeWidth={1.6} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Dark green programs card */}
        <View style={styles.programCard}>
          <Text style={styles.programCardTitle}>We set up 5 ready-made{'\n'}schedules for you</Text>
          {DEFAULT_SCHEDULES.map((s) => (
            <View key={s.category} style={styles.programRow}>
              <View style={styles.programIconWrap}>
                <Icon name={s.iconName} size={18} color={colors.textInverse} strokeWidth={1.6} />
              </View>
              <Text style={styles.programName}>{s.title}</Text>
              <Text style={styles.programTime}>{s.start_time}</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        {denied ? (
          <View style={styles.deniedBlock}>
            <Text style={styles.deniedText}>
              Notification permission denied. You can enable it in Settings.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => Linking.openSettings()}>
              <Text style={styles.primaryBtnTxt}>Open Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => completeOnboarding(navigation)}
            >
              <Text style={styles.skipTxt}>Continue without notifications</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.primaryBtn} onPress={handleAllow} activeOpacity={0.85}>
            <Text style={styles.primaryBtnTxt}>Let's Get Started  →</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },

  header: { alignItems: 'center', gap: spacing.xs },
  appName: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xxl + 4,
    color: colors.primary,
  },
  label: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.primary,
    letterSpacing: 1.5,
  },

  features: { gap: spacing.md },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureTitle: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.text,
    marginBottom: 2,
  },
  featureDesc: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },

  programCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  programCardTitle: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    color: colors.textInverse,
    marginBottom: spacing.sm,
    lineHeight: 28,
  },
  programRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    gap: spacing.md,
  },
  programIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  programName: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.md,
    color: colors.textInverse,
  },
  programTime: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.primaryLight,
  },

  primaryBtn: {
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.textInverse,
    letterSpacing: 0.3,
  },
  deniedBlock: { gap: spacing.sm, alignItems: 'center' },
  deniedText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.dangerText,
    textAlign: 'center',
    lineHeight: 20,
  },
  skipBtn: { paddingVertical: 10 },
  skipTxt: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
