
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { COLORS, RADIUS } from '../constants/theme';

export default function DocumentPickerScreen() {
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuka document picker.';
      Alert.alert('Gagal', message);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.pickBtn}
        onPress={handlePickDocument}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Pilih dokumen dari perangkat"
      >
        <Text style={styles.pickBtnText}>Pilih</Text>
      </TouchableOpacity>

      {selectedFile ? (
        <View style={styles.fileCard}>
          <Text style={styles.fileLabel}>Dokumen terpilih</Text>
          <Text style={styles.fileName} numberOfLines={2}>
            {selectedFile.name}
          </Text>
          {selectedFile.size !== undefined ? (
            <Text style={styles.fileMeta}>
              {(selectedFile.size / 1024).toFixed(1)} KB
              {selectedFile.mimeType ? ` • ${selectedFile.mimeType}` : ''}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  pickBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 32,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  fileCard: {
    marginTop: 20,
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
  },
  fileLabel: {
    color: COLORS.accentText,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  fileName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  fileMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 36,
  },
  topHeader: {
    marginBottom: 14,
  },
  userProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlyph: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  userTextCol: {
    flex: 1,
  },
  greetingTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  greetingSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  heroBand: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 28,
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heroDateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  heroLocationText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 18,
  },
  clockHours: {
    fontSize: 52,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  clockSeconds: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  progressSection: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  progressPercentText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: 8,
    backgroundColor: COLORS.success,
    borderRadius: 4,
  },
  progressCountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressCountItem: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  progressCountStrong: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  progressDividerDot: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionMainTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  sectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  sectionActionText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  alarmCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 24,
  },
  alarmCardActive: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  alarmCardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  alarmLeft: {
    flex: 1,
  },
  alarmTimeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  alarmBigTime: {
    color: COLORS.textPrimary,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  alarmCountdown: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
  alarmLabelText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  alarmMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  challengeChip: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.xs,
  },
  challengeChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  alarmDaysSummary: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyAlarmBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyAlarmTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyAlarmSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  primaryCtaBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 20,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryCtaBtn: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  secondaryCtaText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  weatherHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  weatherHeroMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 46,
  },
  weatherIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTextCol: {
    flex: 1,
    gap: 3,
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weatherLocationText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  weatherGpsPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  weatherGpsPillLive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  weatherGpsPillFallback: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  weatherGpsPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  weatherCondText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  weatherTempCol: {
    alignItems: 'flex-end',
  },
  weatherTempText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  weatherDetailHint: {
    color: COLORS.accentText,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  weatherRefreshBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterTabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTabTextActive: {
    color: COLORS.textOnAccent,
    fontWeight: '800',
  },
  cloudErrorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 14,
  },
  cloudErrorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cloudErrorTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  cloudErrorDesc: {
    color: COLORS.dangerText,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  cloudRetryBtn: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
  },
  cloudRetryText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyTaskBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
  },
  loadingStateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 12,
  },
  emptyTaskTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyTaskSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 19,
  },
  tasksList: {
    gap: 10,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 10,
  },
  taskCardCompleted: {
    opacity: 0.72,
  },
  taskBodyPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  taskTimeCol: {
    width: 54,
    alignItems: 'flex-start',
  },
  taskStartTime: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  taskEndTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  textMuted: {
    color: COLORS.textMuted,
  },
  taskDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  taskMainCol: {
    flex: 1,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  taskPriorityTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  taskPriorityText: {
    fontSize: 10,
    fontWeight: '800',
  },
  taskCategoryText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  taskTitleText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  taskDescText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  checkboxHitArea: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  footer: {
    alignItems: 'center',
    marginTop: 32,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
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

