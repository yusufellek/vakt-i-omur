import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { RootStackParamList } from '../../App';
import { useAuthStore } from '../store/authStore';
import { auth } from '../config/firebase';
import { colors, spacing, radius, fontSize } from '../constants/theme';

type Nav = StackNavigationProp<RootStackParamList, 'ChangePassword'>;

export default function ChangePasswordScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  // Apple Sign-In users cannot change their password
  const isAppleUser = user?.providerData?.some((p) => p.providerId === 'apple.com');

  if (isAppleUser) {
    return (
      <View style={styles.container}>
        <View style={styles.infoBox}>
          <Text style={styles.infoTxt}>
            Password change is not available because you signed in with Apple.
            You can manage your password from your Apple ID settings.
          </Text>
        </View>
      </View>
    );
  }

  async function handleSave() {
    if (!current || !next || !confirm) return;
    if (next !== confirm) {
      Alert.alert('Error', 'New passwords do not match.');
      return;
    }
    if (next.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }
    if (!auth.currentUser?.email) return;

    setLoading(true);
    try {
      const cred = EmailAuthProvider.credential(auth.currentUser.email, current);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, next);
      Alert.alert('Success', 'Your password has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      if (e?.code === 'auth/wrong-password' || e?.code === 'auth/invalid-credential') {
        Alert.alert('Error', 'Current password is incorrect.');
      } else {
        Alert.alert('Error', 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  const canSave = current.length > 0 && next.length >= 6 && confirm.length > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Current Password</Text>
      <TextInput
        style={styles.input}
        value={current}
        onChangeText={setCurrent}
        secureTextEntry
        placeholder="Enter your current password"
        placeholderTextColor={colors.textMuted}
        autoFocus
      />
      <Text style={styles.label}>New Password</Text>
      <TextInput
        style={styles.input}
        value={next}
        onChangeText={setNext}
        secureTextEntry
        placeholder="At least 6 characters"
        placeholderTextColor={colors.textMuted}
      />
      <Text style={styles.label}>New Password (Confirm)</Text>
      <TextInput
        style={styles.input}
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        placeholder="Re-enter your new password"
        placeholderTextColor={colors.textMuted}
        returnKeyType="done"
        onSubmitEditing={handleSave}
      />
      <TouchableOpacity
        style={[styles.btn, (!canSave || loading) && styles.btnDisabled]}
        onPress={handleSave}
        disabled={!canSave || loading}
      >
        {loading
          ? <ActivityIndicator color={colors.textInverse} />
          : <Text style={styles.btnTxt}>Update</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.md },
  label: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.xs, fontWeight: '600', marginTop: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.background,
    marginBottom: spacing.xs,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  btnDisabled: { backgroundColor: colors.textMuted },
  btnTxt: { color: colors.textInverse, fontWeight: '700', fontSize: fontSize.md },
  infoBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    margin: spacing.md,
  },
  infoTxt: { color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 22 },
});
