import React, { useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, TabParamList } from '../../App';
import { DhikrItem, DhikrCategory } from '../types';
import { CATEGORIES } from '../constants/categories';
import { colors, spacing, radius, fontSize, fontFamily } from '../constants/theme';
import Icon from '../components/Icon';
import dhikrData from '../data/dhikr-data.json';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'DhikrLibrary'>,
  StackNavigationProp<RootStackParamList>
>;

const allItems = dhikrData as DhikrItem[];

export default function DhikrLibraryScreen() {
  const navigation = useNavigation<Nav>();
  const [activeCategory, setActiveCategory] = useState<DhikrCategory>('waking');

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

  const filtered = allItems
    .filter((i) => i.category === activeCategory)
    .sort((a, b) => a.order - b.order);

  function openDhikr(item: DhikrItem) {
    navigation.navigate('DhikrDisplay', {
      category: item.category,
      dhikrId: item.id,
      groupId: item.group_id,
      sequenceIndex: 0,
    });
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Screen heading */}
            <View style={styles.screenHeader}>
              <Text style={styles.screenTitle}>Dhikr Library</Text>
              <Text style={styles.screenSubtitle}>
                Supplications to nourish your soul at every moment of the day.
              </Text>
            </View>

            {/* Category chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipContent}
              style={styles.chipBar}
            >
              {CATEGORIES.map((cat) => {
                const active = cat.key === activeCategory;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setActiveCategory(cat.key)}
                  >
                    <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>
                      {cat.label_tr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            {/* Top row: count badge + bookmark */}
            <View style={styles.cardTop}>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeTxt}>×{item.count}</Text>
              </View>
              <TouchableOpacity style={styles.bookmarkBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="bookmark" size={18} color={colors.textMuted} strokeWidth={1.6} />
              </TouchableOpacity>
            </View>

            {/* Arabic text */}
            <Text style={styles.arabic} numberOfLines={3}>{item.arabic}</Text>

            {/* Transliteration */}
            {item.transliteration ? (
              <Text style={styles.translit} numberOfLines={1}>{item.transliteration}</Text>
            ) : null}

            {/* Translation */}
            <Text style={styles.translation} numberOfLines={2}>{item.translation_tr}</Text>

            {/* Footer: source + play button */}
            <View style={styles.cardFooter}>
              <View style={styles.sourceWrap}>
                <Icon name="book-open" size={12} color={colors.textMuted} strokeWidth={1.6} />
                <Text style={styles.sourceTxt}>{item.source}</Text>
              </View>
              <TouchableOpacity style={styles.playBtn} onPress={() => openDhikr(item)}>
                <Icon name="play-circle" size={20} color={colors.textInverse} strokeWidth={1.6} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },

  screenHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  screenTitle: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xxl,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  screenSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  chipBar: { flexGrow: 0 },
  chipContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  chipActive: { backgroundColor: colors.primary },
  chipTxt: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    color: colors.primaryDark,
  },
  chipTxtActive: { color: colors.textInverse },

  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },

  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  countBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  countBadgeTxt: {
    fontFamily: fontFamily.label,
    fontSize: fontSize.xs,
    color: colors.primary,
  },
  bookmarkBtn: { padding: 2 },

  arabic: {
    fontFamily: fontFamily.arabic,
    fontSize: 22,
    color: colors.text,
    textAlign: 'right',
    lineHeight: 38,
    marginBottom: spacing.sm,
  },
  translit: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.primary,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  translation: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sourceWrap: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sourceTxt: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
