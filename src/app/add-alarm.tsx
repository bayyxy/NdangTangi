// src/app/add-alarm.tsx
// Formulir Pasang dan Ubah Alarm Bangun Pagi

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Alarm, AlarmChallenge, ChallengeType, RepeatDay } from '../types/alarm';
import { useAlarmStore } from '../store/alarmStore';
import { generateId, getTimeUntil } from '../utils/helpers';
import { COLORS, HIT_SLOP, RADIUS } from '../constants/theme';

const DAYS: { key: RepeatDay; label: string }[] = [
  { key: 'sun', label: 'Min' },
  { key: 'mon', label: 'Sen' },
  { key: 'tue', label: 'Sel' },
  { key: 'wed', label: 'Rab' },
  { key: 'thu', label: 'Kam' },
  { key: 'fri', label: 'Jum' },
  { key: 'sat', label: 'Sab' },
];

const CHALLENGES: {
  type: ChallengeType;
  label: string;
  tagline: string;
  desc: string;
}[] = [
  {
    type: 'tap',
    label: 'Ketuk Acak',
    tagline: 'Fokus dan akurasi',
    desc: 'Ketuk target angka acak berurutan di layar tanpa melakukan kesalahan.',
  },
  {
    type: 'swipe',
    label: 'Geser Pola',
    tagline: 'Refleks motorik',
    desc: 'Geser layar mengikuti urutan kombinasi arah panah yang ditentukan.',
  },
  {
    type: 'shake',
    label: 'Guncang HP',
    tagline: 'Aktivitas fisik',
    desc: 'Guncangkan perangkat secara konstan hingga durasi timer selesai.',
  },
  {
    type: 'pose',
    label: 'Gerak Kamera',
    tagline: 'Berdiri & ayun tangan',
    desc: 'Berdiri di depan kamera, angkat tangan di atas bahu lalu turunkan berulang 5–10 detik.',
  },
];

const DIFFICULTIES: {
  key: 'easy' | 'medium' | 'hard';
  label: string;
  desc: string;
  color: string;
  bg: string;
}[] = [
  {
    key: 'easy',
    label: 'Mudah',
    desc: 'Bangun santai (target lebih sedikit)',
    color: COLORS.success,
    bg: COLORS.successSoft,
  },
  {
    key: 'medium',
    label: 'Sedang',
    desc: 'Standar disiplin harian',
    color: COLORS.warning,
    bg: COLORS.warningSoft,
  },
  {
    key: 'hard',
    label: 'Sulit',
    desc: 'Intensitas penuh anti kesiangan',
    color: COLORS.dangerText,
    bg: COLORS.dangerSoft,
  },
];

export default function AddAlarmScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId?: string }>();
  const { alarms, addAlarm, updateAlarm } = useAlarmStore();

  const existing = alarmId ? alarms.find((a) => a.id === alarmId) : undefined;

  const [hour, setHour] = useState(existing?.hour ?? 6);
  const [minute, setMinute] = useState(existing?.minute ?? 0);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [isLabelFocused, setIsLabelFocused] = useState(false);
  const [repeatDays, setRepeatDays] = useState<RepeatDay[]>(existing?.repeatDays ?? []);
  const [challenge, setChallenge] = useState<AlarmChallenge>(
    existing?.challenge ?? { type: 'tap', difficulty: 'medium' }
  );
  const [snoozeEnabled, setSnoozeEnabled] = useState(existing?.snoozeEnabled ?? false);

  useEffect(() => {
    if (existing) {
      setHour(existing.hour);
      setMinute(existing.minute);
      setLabel(existing.label ?? '');
      setRepeatDays(existing.repeatDays);
      setChallenge(existing.challenge);
      setSnoozeEnabled(existing.snoozeEnabled);
    }
  }, [alarmId, existing]);

  const toggleDay = (day: RepeatDay) => {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const setWeekdayPreset = () => {
    setRepeatDays(['mon', 'tue', 'wed', 'thu', 'fri']);
  };

  const setEverydayPreset = () => {
    setRepeatDays(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']);
  };

  const clearDaysPreset = () => {
    setRepeatDays([]);
  };

  const adjustHour = (delta: number) => setHour((h) => (h + delta + 24) % 24);
  const adjustMinute = (delta: number) => setMinute((m) => (m + delta + 60) % 60);

  const handleSave = async () => {
    const alarm: Alarm = {
      id: existing?.id ?? generateId(),
      hour,
      minute,
      label: label.trim(),
      enabled: true,
      repeatDays,
      challenge,
      snoozeEnabled,
      snoozeCount: 0,
      maxSnooze: snoozeEnabled ? 3 : 0,
      createdAt: existing?.createdAt ?? Date.now(),
    };

    if (existing) {
      await updateAlarm(alarm);
    } else {
      await addAlarm(alarm);
    }

    router.back();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topHeader}>
        <Text style={styles.pageTitle}>
          {existing ? 'Ubah Konfigurasi Alarm' : 'Pasang Alarm Baru'}
        </Text>
        <Text style={styles.pageSubtitle}>Tentukan waktu dan misi penghenti alarm</Text>
      </View>

      {/* Bagian 1: Waktu Alarm */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>Waktu alarm</Text>
          <Text style={styles.relativeNotice}>
            Berdering dalam {getTimeUntil(hour, minute)}
          </Text>
        </View>

        <View style={styles.pickerContainer}>
          {/* Kolom Jam */}
          <View style={styles.timeUnitBlock}>
            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => adjustHour(1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Tambah satu jam"
            >
              <Ionicons name="add" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>

            <View style={styles.timeDisplayBox}>
              <Text style={styles.digitText}>{String(hour).padStart(2, '0')}</Text>
              <Text style={styles.unitSubText}>JAM</Text>
            </View>

            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => adjustHour(-1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Kurangi satu jam"
            >
              <Ionicons name="remove" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.timeColon}>:</Text>

          {/* Kolom Menit */}
          <View style={styles.timeUnitBlock}>
            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => adjustMinute(1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Tambah satu menit"
            >
              <Ionicons name="add" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>

            <View style={styles.timeDisplayBox}>
              <Text style={styles.digitText}>{String(minute).padStart(2, '0')}</Text>
              <Text style={styles.unitSubText}>MENIT</Text>
            </View>

            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => adjustMinute(-1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Kurangi satu menit"
            >
              <Ionicons name="remove" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tombol Cepat Penyesuaian Waktu */}
        <View style={styles.quickPresetRow}>
          <TouchableOpacity
            style={styles.quickPresetBtn}
            onPress={() => {
              setHour(6);
              setMinute(0);
            }}
            accessibilityRole="button"
            accessibilityLabel="Atur alarm pukul 06:00 pagi"
          >
            <Text style={styles.quickPresetText}>06:00 Pagi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickPresetBtn}
            onPress={() => {
              setHour(7);
              setMinute(0);
            }}
            accessibilityRole="button"
            accessibilityLabel="Atur alarm pukul 07:00 pagi"
          >
            <Text style={styles.quickPresetText}>07:00 Pagi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickPresetBtn}
            onPress={() => adjustMinute(15)}
            accessibilityRole="button"
            accessibilityLabel="Tambah lima belas menit"
          >
            <Text style={styles.quickPresetText}>+15 Menit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bagian 2: Label Alarm */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Label dan catatan</Text>
        <TextInput
          style={[styles.inputField, isLabelFocused && styles.inputFieldFocused]}
          placeholder="Contoh: Bangun Kuliah Pagi, Olahraga"
          placeholderTextColor={COLORS.textMuted}
          value={label}
          onChangeText={setLabel}
          onFocus={() => setIsLabelFocused(true)}
          onBlur={() => setIsLabelFocused(false)}
          maxLength={40}
          accessibilityLabel="Label dan catatan alarm"
        />
      </View>

      {/* Bagian 3: Jadwal Pengulangan */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>Hari aktif</Text>
          <View style={styles.presetGroup}>
            <TouchableOpacity
              onPress={setWeekdayPreset}
              style={styles.presetTextBtn}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Pilih hari kerja Senin sampai Jumat"
            >
              <Text style={styles.presetText}>Kerja</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={setEverydayPreset}
              style={styles.presetTextBtn}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Pilih setiap hari"
            >
              <Text style={styles.presetText}>Semua</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={clearDaysPreset}
              style={styles.presetTextBtn}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Reset pilihan hari"
            >
              <Text style={styles.presetText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.daysRow}>
          {DAYS.map(({ key, label: dayLabel }) => {
            const active = repeatDays.includes(key);
            return (
              <TouchableOpacity
                key={key}
                style={[styles.dayButton, active && styles.dayButtonActive]}
                onPress={() => toggleDay(key)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Hari ${dayLabel}`}
              >
                <Text style={[styles.dayButtonText, active && styles.dayButtonTextActive]}>
                  {dayLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.repeatSummaryText}>
          {repeatDays.length === 0
            ? 'Alarm hanya akan berdering satu kali saat waktu tiba.'
            : `Berulang setiap: ${repeatDays.map((d) => DAYS.find((x) => x.key === d)?.label).join(', ')}`}
        </Text>
      </View>

      {/* Bagian 4: Misi Bangun (Tantangan) */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Metode tantangan bangun</Text>
        <Text style={styles.sectionSubDesc}>
          Alarm tidak dapat dimatikan sebelum kamu menyelesaikan tantangan ini.
        </Text>

        <View style={styles.challengeGrid}>
          {CHALLENGES.map((c) => {
            const isSelected = challenge.type === c.type;
            return (
              <TouchableOpacity
                key={c.type}
                style={[styles.challengeCard, isSelected && styles.challengeCardActive]}
                onPress={() => setChallenge({ ...challenge, type: c.type })}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.challengeCardTop}>
                  <Text style={[styles.challengeBadge, isSelected && styles.challengeBadgeActive]}>
                    {c.tagline}
                  </Text>
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                </View>
                <Text style={[styles.challengeCardTitle, isSelected && styles.challengeTitleActive]}>
                  {c.label}
                </Text>
                <Text style={styles.challengeCardDesc}>{c.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Bagian 5: Tingkat Kesulitan Misi */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Intensitas kesulitan</Text>
        <View style={styles.difficultyContainer}>
          {DIFFICULTIES.map((d) => {
            const isSelected = challenge.difficulty === d.key;
            return (
              <TouchableOpacity
                key={d.key}
                style={[
                  styles.difficultyOption,
                  isSelected && { borderColor: d.color, backgroundColor: d.bg },
                ]}
                onPress={() => setChallenge({ ...challenge, difficulty: d.key })}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.diffHeader}>
                  <Text style={[styles.diffName, isSelected && { color: d.color }]}>
                    {d.label}
                  </Text>
                  {isSelected && (
                    <View style={[styles.diffDot, { backgroundColor: d.color }]} />
                  )}
                </View>
                <Text style={styles.diffDescText}>{d.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Bagian 6: Snooze */}
      <View style={[styles.card, styles.snoozeRow]}>
        <View style={styles.snoozeInfo}>
          <Text style={styles.sectionLabel}>Izinkan tunda (snooze)</Text>
          <Text style={styles.snoozeSub}>
            Maksimal 3 kali tunda dengan interval 5 menit per tunda.
          </Text>
        </View>
        <Switch
          value={snoozeEnabled}
          onValueChange={setSnoozeEnabled}
          trackColor={{ false: COLORS.border, true: COLORS.accent }}
          thumbColor={COLORS.textPrimary}
          accessibilityLabel="Izinkan tunda alarm"
        />
      </View>

      {/* Tombol Simpan */}
      <TouchableOpacity
        style={styles.saveActionButton}
        onPress={handleSave}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Simpan dan aktifkan alarm"
      >
        <Text style={styles.saveActionText}>
          {existing ? 'Perbarui Alarm' : 'Simpan dan Aktifkan'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.studentFooter}>
        Bayu Adi Nugroho (NIM: 202410370110193)
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 18,
    paddingTop: 20,
    paddingBottom: 48,
  },
  topHeader: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionSubDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 14,
    marginTop: 4,
    lineHeight: 18,
  },
  relativeNotice: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentText,
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  timeUnitBlock: {
    alignItems: 'center',
    gap: 8,
  },
  stepperButton: {
    width: 64,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeDisplayBox: {
    width: 92,
    height: 84,
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontSize: 48,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -1,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  unitSubText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginTop: -2,
  },
  timeColon: {
    fontSize: 44,
    fontWeight: '900',
    color: COLORS.textSecondary,
    marginTop: -12,
  },
  quickPresetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  quickPresetBtn: {
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.sm,
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPresetText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  inputField: {
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: 14,
    color: COLORS.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    marginTop: 8,
  },
  inputFieldFocused: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  presetGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presetTextBtn: {
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  presetText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  dayButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  dayButtonText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dayButtonTextActive: {
    color: COLORS.textOnAccent,
    fontWeight: '800',
  },
  repeatSummaryText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 12,
    lineHeight: 18,
  },
  challengeGrid: {
    gap: 10,
  },
  challengeCard: {
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  challengeCardActive: {
    borderColor: COLORS.borderFocus,
    backgroundColor: COLORS.accentSoft,
  },
  challengeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  challengeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  challengeBadgeActive: {
    color: COLORS.accentText,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: COLORS.borderFocus,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accentText,
  },
  challengeCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  challengeTitleActive: {
    color: COLORS.textPrimary,
  },
  challengeCardDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  difficultyContainer: {
    gap: 8,
    marginTop: 10,
  },
  difficultyOption: {
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.sm,
    padding: 12,
    minHeight: 56,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  diffHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diffName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  diffDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  diffDescText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  snoozeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  snoozeInfo: {
    flex: 1,
    paddingRight: 12,
  },
  snoozeSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
  saveActionButton: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveActionText: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '900',
  },
  studentFooter: {
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 20,
    fontSize: 12,
    fontWeight: '600',
  },
});
