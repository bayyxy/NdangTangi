// src/app/(tabs)/stats.tsx
// Statistik & Ringkasan Produktivitas Harian

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTaskStore } from '../../store/taskStore';
import { useAlarmStore } from '../../store/alarmStore';
import { CATEGORY_LABELS, TaskCategory } from '../../types/task';
import { COLORS, RADIUS } from '../../constants/theme';

function StatDonut({ percent, color }: { percent: number; color: string }) {
  const SIZE = 92;
  const STROKE = 8;
  const INNER = SIZE - STROKE * 2;
  const rightRotation = -180 + (Math.min(percent, 50) / 50) * 180;
  const leftRotation = (Math.max(0, percent - 50) / 50) * 180;

  return (
    <View style={{ width: SIZE, height: SIZE }}>
      <View
        style={{
          position: 'absolute',
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          borderWidth: STROKE,
          borderColor: COLORS.border,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 0,
          width: SIZE / 2,
          height: SIZE,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            right: 0,
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            borderWidth: STROKE,
            borderColor: color,
            transform: [{ rotate: `${rightRotation}deg` }],
          }}
        />
      </View>
      {percent > 50 && (
        <View
          style={{
            position: 'absolute',
            left: 0,
            width: SIZE / 2,
            height: SIZE,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: 0,
              width: SIZE,
              height: SIZE,
              borderRadius: SIZE / 2,
              borderWidth: STROKE,
              borderColor: color,
              transform: [{ rotate: `${leftRotation}deg` }],
            }}
          />
        </View>
      )}
      <View
        style={{
          position: 'absolute',
          top: STROKE,
          left: STROKE,
          width: INNER,
          height: INNER,
          borderRadius: INNER / 2,
          backgroundColor: COLORS.surfaceRecessed,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={styles.donutInnerText}>{percent}%</Text>
      </View>
    </View>
  );
}

function BarRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={barStyles.row}>
      <Text style={barStyles.label} numberOfLines={1}>
        {label}
      </Text>
      <View style={barStyles.track}>
        <View style={[barStyles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={barStyles.count}>{count}</Text>
    </View>
  );
}

const barStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', width: 104 },
  track: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4 },
  count: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    width: 26,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});

export default function StatsScreen() {
  const { tasks, isLoading, loadTasks } = useTaskStore();
  const { alarms, loadAlarms } = useAlarmStore();

  useEffect(() => {
    loadTasks();
    loadAlarms();
  }, [loadTasks, loadAlarms]);

  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const pending = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const byCategory = (['kuliah', 'praktikum', 'tugas', 'pribadi'] as TaskCategory[]).map(
    (cat) => ({
      cat,
      label: CATEGORY_LABELS[cat],
      count: tasks.filter((t) => t.category === cat).length,
    })
  );

  // Palet terkendali sesuai DESIGN.md tanpa warna acak tambahan
  const catColors: Record<TaskCategory, string> = {
    kuliah: COLORS.accentText,
    praktikum: COLORS.success,
    tugas: COLORS.warning,
    pribadi: COLORS.textSecondary,
  };

  const high = tasks.filter((t) => t.priority === 'high').length;
  const medium = tasks.filter((t) => t.priority === 'medium').length;
  const low = tasks.filter((t) => t.priority === 'low').length;

  const enabledAlarms = alarms.filter((a) => a.enabled).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Statistik</Text>
        <Text style={styles.pageSubtitle}>
          Ringkasan penyelesaian agenda dan kesiapan alarm
        </Text>
      </View>

      {isLoading && total === 0 ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="small" color={COLORS.accentText} />
          <Text style={styles.emptySub}>Memuat statistik agenda...</Text>
        </View>
      ) : total === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Belum ada data agenda</Text>
          <Text style={styles.emptySub}>
            Tambahkan minimal satu agenda harian agar tingkat penyelesaian dan distribusi prioritas dapat dihitung.
          </Text>
          <TouchableOpacity
            style={styles.emptyCtaBtn}
            onPress={() => router.push('/add-task')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Tambah agenda pertama"
          >
            <Text style={styles.emptyCtaText}>Tambah Agenda Pertama</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Hero Tunggal: Jawaban Utama Penyelesaian Hari Ini */}
          <View style={styles.heroCard}>
            <Text style={styles.cardHeading}>Seberapa banyak agenda hari ini selesai?</Text>
            <View style={styles.donutRow}>
              <StatDonut percent={pct} color={COLORS.success} />
              <View style={styles.heroMetrics}>
                <View style={styles.metricLine}>
                  <Text style={styles.metricNum}>{done}</Text>
                  <Text style={styles.metricLabel}>Selesai dikerjakan</Text>
                </View>
                <View style={styles.metricLine}>
                  <Text style={[styles.metricNum, { color: COLORS.warning }]}>{pending}</Text>
                  <Text style={styles.metricLabel}>Menunggu aksi</Text>
                </View>
                <View style={styles.metricLine}>
                  <Text style={[styles.metricNum, { color: COLORS.textSecondary }]}>
                    {total}
                  </Text>
                  <Text style={styles.metricLabel}>Total agenda</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Distribusi Kategori */}
          <View style={styles.section}>
            <Text style={styles.cardHeading}>Distribusi per kategori</Text>
            {byCategory.map(({ cat, label, count }) => (
              <BarRow
                key={cat}
                label={label}
                count={count}
                total={total}
                color={catColors[cat]}
              />
            ))}
          </View>

          {/* Distribusi Prioritas */}
          <View style={styles.section}>
            <Text style={styles.cardHeading}>Distribusi per prioritas</Text>
            <BarRow label="Tinggi" count={high} total={total} color={COLORS.dangerText} />
            <BarRow label="Sedang" count={medium} total={total} color={COLORS.warning} />
            <BarRow label="Rendah" count={low} total={total} color={COLORS.success} />
          </View>
        </>
      )}

      {/* Status Alarm Bangun Pagi */}
      <View style={styles.section}>
        <Text style={styles.cardHeading}>Kesiapan alarm bangun pagi</Text>
        <View style={styles.alarmStatsRow}>
          <View style={styles.alarmStatCard}>
            <Text style={[styles.alarmStatValue, { color: COLORS.accentText }]}>
              {alarms.length}
            </Text>
            <Text style={styles.alarmStatLabel}>Total alarm</Text>
          </View>
          <View style={styles.alarmStatCard}>
            <Text style={[styles.alarmStatValue, { color: COLORS.success }]}>
              {enabledAlarms}
            </Text>
            <Text style={styles.alarmStatLabel}>Aktif</Text>
          </View>
          <View style={styles.alarmStatCard}>
            <Text style={[styles.alarmStatValue, { color: COLORS.textSecondary }]}>
              {alarms.length - enabledAlarms}
            </Text>
            <Text style={styles.alarmStatLabel}>Nonaktif</Text>
          </View>
        </View>
      </View>

      {/* Catatan Ringkas Berbasis Progres Nyata */}
      {total > 0 ? (
        <View style={styles.insightRow}>
          <Ionicons
            name={pct >= 80 ? 'checkmark-done-outline' : 'flag-outline'}
            size={20}
            color={pct >= 80 ? COLORS.success : COLORS.accentText}
          />
          <Text style={styles.insightText}>
            {pct >= 80
              ? `Sebanyak ${done} dari ${total} agenda hari ini sudah selesai.`
              : pct >= 50
                ? `Lebih dari separuh agenda selesai. Tersisa ${pending} tugas lagi.`
                : `Masih ada ${pending} agenda menunggu. Mulai dari prioritas tertinggi.`}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  headerBlock: { marginBottom: 22 },
  pageTitle: { color: COLORS.textPrimary, fontSize: 26, fontWeight: '900' },
  pageSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800' },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 18,
  },
  emptyCtaBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
  },
  emptyCtaText: { color: COLORS.textOnAccent, fontSize: 13, fontWeight: '800' },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 16,
  },
  cardHeading: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 16,
  },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  donutInnerText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  heroMetrics: { flex: 1, gap: 10 },
  metricLine: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  metricNum: {
    color: COLORS.success,
    fontSize: 20,
    fontWeight: '900',
    width: 32,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  section: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 18,
    marginBottom: 16,
  },
  alarmStatsRow: { flexDirection: 'row', gap: 10 },
  alarmStatCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 14,
    alignItems: 'center',
  },
  alarmStatValue: { fontSize: 24, fontWeight: '900', fontVariant: ['tabular-nums'] },
  alarmStatLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  insightRow: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  insightText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
});
