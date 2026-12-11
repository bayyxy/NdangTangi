// src/app/briefing/[id].tsx
// Layar Detail Panduan Kesiapan Pagi

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { CampusTip } from '../../types/briefing';
import { fetchTipDetail } from '../../services/briefingService';
import LoadingIndicator from '../../components/LoadingIndicator';
import ErrorMessage from '../../components/ErrorMessage';
import { COLORS, RADIUS } from '../../constants/theme';

export default function TipDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [tip, setTip] = useState<CampusTip | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    setError(null);

    fetchTipDetail(id)
      .then((result) => {
        setTip(result);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message || 'Panduan tidak ditemukan.');
        setLoading(false);
      });
  }, [id]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {loading ? (
        <LoadingIndicator message="Mengambil konten detail panduan..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => router.back()} />
      ) : tip ? (
        <View style={styles.articleCard}>
          <View style={styles.metaRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{tip.category}</Text>
            </View>
            <Text style={styles.readTimeText}>{tip.readTime} baca</Text>
          </View>

          <Text style={styles.title}>{tip.title}</Text>
          <Text style={styles.summary}>{tip.summary}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionHeader}>Penjelasan praktis</Text>
          <Text style={styles.bodyContent}>{tip.content}</Text>

          <View style={styles.actionSection}>
            <Text style={styles.sectionHeader}>Daftar langkah persiapan</Text>
            {tip.actionItems.map((action, index) => (
              <View key={index} style={styles.actionItemRow}>
                <View style={styles.checkboxIndicator}>
                  <Ionicons name="checkmark" size={13} color={COLORS.textOnAccent} />
                </View>
                <Text style={styles.actionText}>{action}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => router.back()}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Selesai membaca dan kembali"
          >
            <Text style={styles.doneButtonText}>Selesai Membaca</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Footer Mahasiswa */}
      <View style={styles.footer}>
        <Text style={styles.footerAuthor}>Bayu Adi Nugroho</Text>
        <Text style={styles.footerNim}>NIM: 202410370110193</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    padding: 18,
    paddingBottom: 40,
  },
  articleCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryBadge: {
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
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
    fontSize: 21,
    fontWeight: '900',
    lineHeight: 27,
    marginBottom: 8,
  },
  summary: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  sectionHeader: {
    color: COLORS.accentText,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  bodyContent: {
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
  },
  actionSection: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 20,
  },
  actionItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
  },
  checkboxIndicator: {
    width: 20,
    height: 20,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  actionText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  doneButton: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  doneButtonText: {
    color: COLORS.textOnAccent,
    fontSize: 14,
    fontWeight: '900',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 8,
  },
  footerAuthor: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  footerNim: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});
