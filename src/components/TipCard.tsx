// src/components/TipCard.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CampusTip } from '../types/briefing';
import { COLORS, RADIUS } from '../constants/theme';

interface Props {
  tip: CampusTip;
}

export default function TipCard({ tip }: Props) {
  const handlePress = () => {
    router.push(`/briefing/${tip.id}`);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`Buka panduan ${tip.title}`}
    >
      <View style={styles.topRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{tip.category}</Text>
        </View>
        <Text style={styles.readTimeText}>{tip.readTime}</Text>
      </View>

      <Text style={styles.title}>{tip.title}</Text>
      <Text style={styles.summary} numberOfLines={2}>
        {tip.summary}
      </Text>

      <View style={styles.footerRow}>
        <Text style={styles.actionCount}>
          {tip.actionItems.length} poin aksi persiapan
        </Text>
        <View style={styles.readMoreRow}>
          <Text style={styles.readMore}>Baca panduan</Text>
          <Ionicons name="chevron-forward" size={14} color={COLORS.accentText} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  categoryText: {
    color: COLORS.accentText,
    fontSize: 11,
    fontWeight: '700',
  },
  readTimeText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
    marginBottom: 6,
  },
  summary: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  actionCount: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  readMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  readMore: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
});
