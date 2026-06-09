import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DhikrItem } from '../types';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';

interface Props {
  item: DhikrItem;
  tapCount: number;
  done: boolean;
  onTap: () => void;
  accentColor?: string;
}

export default function DhikrCard({ item, tapCount, done, onTap, accentColor }: Props) {
  const accent = accentColor ?? colors.primary;

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onTap} style={styles.card}>
      <Text style={styles.arabic}>{item.arabic}</Text>
      <Text style={[styles.transliteration, { color: accent }]}>{item.transliteration}</Text>
      <Text style={styles.translation}>{item.translation_tr}</Text>
      <Text style={styles.source}>{item.source}</Text>

      {item.count > 1 && (
        <View style={styles.counterRow}>
          <Text style={[styles.counter, { color: accent }, done && styles.counterDone]}>
            {done ? 'Completed ✓' : `${tapCount} / ${item.count}`}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  arabic: {
    fontFamily: fontFamily.arabic,
    fontSize: fontSize.xxl,
    lineHeight: 52,
    color: colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: spacing.md + 4,
  },
  transliteration: {
    fontSize: fontSize.md,
    fontStyle: 'italic',
    lineHeight: 24,
    marginBottom: 14,
  },
  translation: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: 14,
  },
  source: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: 4,
  },
  counterRow: {
    marginTop: spacing.md + 4,
    alignItems: 'center',
  },
  counter: {
    fontSize: 22,
    fontWeight: '700',
  },
  counterDone: {
    color: colors.primaryDark,
  },
});
