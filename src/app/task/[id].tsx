// src/app/task/[id].tsx
// Layar Detail Daily Task

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useTaskStore } from '../../store/taskStore';
import { PRIORITY_CONFIG, CATEGORY_LABELS } from '../../types/task';
import { COLORS, RADIUS } from '../../constants/theme';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, toggleTask, removeTask } = useTaskStore();

  const task = tasks.find((t) => t.id === id);

  if (!task) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundTitle}>Agenda tidak ditemukan</Text>
        <Text style={styles.notFoundDesc}>
          {`Jadwal tugas dengan ID "${id}" mungkin telah dihapus.`}
        </Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke beranda"
        >
          <Text style={styles.backBtnText}>Kembali ke Beranda</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const priorityMeta = PRIORITY_CONFIG[task.priority];

  const handleDelete = () => {
    Alert.alert(
      'Hapus Agenda',
      `Yakin ingin menghapus agenda "${task.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await removeTask(task.id);
            router.back();
          },
        },
      ]
    );
  };

  const handleToggle = async () => {
    await toggleTask(task.id);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Kartu Utama Detail Task */}
      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.priorityBadge,
              { backgroundColor: priorityMeta.bg, borderColor: priorityMeta.border },
            ]}
          >
            <View style={[styles.priorityDot, { backgroundColor: priorityMeta.color }]} />
            <Text style={[styles.priorityText, { color: priorityMeta.color }]}>
              {priorityMeta.label}
            </Text>
          </View>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>
              {CATEGORY_LABELS[task.category]}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{task.title}</Text>

        {/* Waktu Jadwal */}
        <View style={styles.detailBox}>
          <View style={styles.detailLabelRow}>
            <Ionicons name="time-outline" size={15} color={COLORS.accentText} />
            <Text style={styles.detailLabel}>Waktu pelaksanaan</Text>
          </View>
          <Text style={styles.timeValue}>
            {task.startTime} {task.endTime ? `sampai ${task.endTime}` : ''} WIB
          </Text>
        </View>

        {/* Deskripsi */}
        {task.description ? (
          <View style={styles.detailBox}>
            <View style={styles.detailLabelRow}>
              <Ionicons name="document-text-outline" size={15} color={COLORS.textSecondary} />
              <Text style={styles.detailLabel}>Catatan dan detail</Text>
            </View>
            <Text style={styles.descText}>{task.description}</Text>
          </View>
        ) : null}

        {/* Status Penyelesaian */}
        <TouchableOpacity
          style={[styles.statusToggleBox, task.completed ? styles.statusDone : styles.statusPending]}
          onPress={handleToggle}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={`Ubah status tugas ${task.title}`}
        >
          <View style={[styles.checkboxIndicator, task.completed && styles.checkboxDone]}>
            {task.completed ? (
              <Ionicons name="checkmark" size={16} color={COLORS.textOnAccent} />
            ) : null}
          </View>
          <View style={styles.statusTextBox}>
            <Text style={styles.statusTitle}>
              {task.completed ? 'Selesai dikerjakan' : 'Perlu dikerjakan'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {task.completed
                ? 'Ketuk untuk menandai sebagai belum selesai'
                : 'Ketuk untuk menandai tugas sudah selesai'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Tombol Hapus */}
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Hapus agenda ini"
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.dangerText} />
          <Text style={styles.deleteText}>Hapus Agenda</Text>
        </TouchableOpacity>
      </View>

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
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  notFoundContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  notFoundDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  backBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    minHeight: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '800',
  },
  categoryBadge: {
    backgroundColor: COLORS.surfaceRecessed,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
    marginBottom: 16,
  },
  detailBox: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 12,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  detailLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  timeValue: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  descText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  statusToggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    minHeight: 56,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 16,
  },
  statusDone: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  statusPending: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.borderInteractive,
  },
  checkboxIndicator: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.xs,
    borderWidth: 2,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  statusTextBox: {
    flex: 1,
  },
  statusTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  statusSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.md,
    minHeight: 48,
  },
  deleteText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '800',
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
