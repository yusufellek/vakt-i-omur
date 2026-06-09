import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { signInWithApple } from '../services/authService';
import { createUserProfile } from '../repositories/userRepository';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';

type Nav = StackNavigationProp<RootStackParamList, 'Auth'>;

export default function AuthScreen() {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(false);

  async function handleApple() {
    setLoading(true);
    try {
      const result = await signInWithApple();
      const u = result.user;
      await createUserProfile({
        uid: u.uid,
        displayName: u.displayName,
        email: u.email,
        photoURL: u.photoURL,
        createdAt: Date.now(),
      });
    } catch (e: any) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Error', e.message ?? 'Apple sign in failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <Icon name="crescent-star" size={40} color={colors.textInverse} strokeWidth={1.5} />
          </View>
          <Text style={styles.appName}>Vakt-i Ömür</Text>
          <Text style={styles.tagline}>
            Your digital companion{'\n'}on the path to peace.
          </Text>
        </View>

        <View style={styles.buttons}>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={radius.full}
            style={styles.appleBtn}
            onPress={handleApple}
          />

          <TouchableOpacity
            style={styles.emailBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.85}
          >
            <Icon name="mail" size={18} color={colors.primary} strokeWidth={1.8} />
            <Text style={styles.emailTxt}>Continue with Email</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.disclaimer}>
          By continuing, you agree to our{' '}
          <Text style={styles.disclaimerLink}>Terms of Service</Text>
          {' '}and{' '}
          <Text style={styles.disclaimerLink}>Privacy Policy</Text>
          .
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  appName: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.hero,
    color: colors.primary,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  buttons: { gap: spacing.md, marginBottom: spacing.lg },
  appleBtn: { width: '100%', height: 56 },
  emailBtn: {
    height: 56,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emailTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.primary,
  },
  disclaimer: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  disclaimerLink: { color: colors.primary, fontWeight: '600' },
});
