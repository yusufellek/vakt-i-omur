import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, radius, fontSize } from '../constants/theme';

interface Props {
  label: string;
  active: boolean;
  activeColor: string;
  onPress: () => void;
}

export default function CategoryChip({ label, active, activeColor, onPress }: Props) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && { backgroundColor: activeColor, borderColor: activeColor }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.txt, active && styles.txtActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.primaryLight,
  },
  txt: { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: '500' },
  txtActive: { color: colors.textInverse },
});
