import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { registerWithEmail, signOut } from '../services/authService';
import { createUserProfile } from '../repositories/userRepository';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';

type Nav = StackNavigationProp<RootStackParamList, 'Register'>;

export default function RegisterScreen() {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const result = await registerWithEmail(email.trim(), password, name.trim());
      const u = result.user;
      await createUserProfile({
        uid: u.uid,
        displayName: name.trim(),
        email: u.email,
        photoURL: null,
        createdAt: Date.now(),
      });
      await signOut();
      navigation.navigate('Login');
    } catch (e: any) {
      Alert.alert('Registration failed', translateFirebaseError(e.code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.appName}>Vakt-i Ömür</Text>
            <Text style={styles.tagline}>Begin your spiritual journey with peace.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Name</Text>
            <View style={styles.inputWrap}>
              <Icon name="user" size={18} color={colors.textMuted} strokeWidth={1.6} />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />
            </View>

            <Text style={[styles.fieldLabel, { marginTop: spacing.xs }]}>Email</Text>
            <View style={styles.inputWrap}>
              <Icon name="mail" size={18} color={colors.textMuted} strokeWidth={1.6} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="example@mail.com"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <Text style={[styles.fieldLabel, { marginTop: spacing.xs }]}>Password</Text>
            <View style={styles.inputWrap}>
              <Icon name="lock" size={18} color={colors.textMuted} strokeWidth={1.6} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity
                onPress={() => setShowPass(!showPass)}
                style={styles.eyeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name={showPass ? 'eye-off' : 'eye'} size={18} color={colors.textMuted} strokeWidth={1.6} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.registerBtn, loading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={styles.registerBtnTxt}>Sign Up  →</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.switchLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.switchTxt}>
              Already have an account?{' '}
              <Text style={styles.switchHighlight}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function translateFirebaseError(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use': return 'This email address is already in use.';
    case 'auth/invalid-email': return 'Invalid email address.';
    case 'auth/weak-password': return 'Password is too weak. Use at least 8 characters.';
    default: return 'Registration failed. Please try again.';
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  header: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.sm },
  appName: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xxl,
    color: colors.primary,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 4,
    gap: spacing.sm,
  },
  fieldLabel: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.sm,
    color: colors.text,
    marginBottom: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLow,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 52,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    color: colors.text,
    height: '100%',
  },
  eyeBtn: { padding: 4 },
  registerBtn: {
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  btnDisabled: { opacity: 0.6 },
  registerBtnTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.md,
    color: colors.textInverse,
    letterSpacing: 0.3,
  },
  switchLink: { alignItems: 'center', paddingVertical: spacing.sm },
  switchTxt: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  switchHighlight: {
    fontFamily: fontFamily.label,
    color: colors.primary,
  },
});
