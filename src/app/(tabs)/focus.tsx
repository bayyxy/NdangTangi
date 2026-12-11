// src/app/(tabs)/focus.tsx
// Pomodoro Focus Timer (25/5 teknik belajar)

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { COLORS, RADIUS } from '../../constants/theme';

type SessionType = 'work' | 'short' | 'long';

const DURATIONS: Record<SessionType, number> = {
  work: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const SESSION_LABELS: Record<SessionType, string> = {
  work: 'Sesi Fokus',
  short: 'Istirahat Pendek',
  long: 'Istirahat Panjang',
};

const SESSION_COLORS: Record<SessionType, string> = {
  work: COLORS.accent,
  short: COLORS.success,
  long: COLORS.info,
};

function formatCountdown(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ArcProgress({ percent, color }: { percent: number; color: string }) {
  const SIZE = 224;
  const STROKE = 11;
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
        }}
      />
    </View>
  );
}

export default function FocusScreen() {
  const [sessionType, setSessionType] = useState<SessionType>('work');
  const [remaining, setRemaining] = useState(DURATIONS.work);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);

  const totalDuration = DURATIONS[sessionType];
  const elapsed = totalDuration - remaining;
  const arcPercent = totalDuration > 0 ? (elapsed / totalDuration) * 100 : 0;
  const activeColor = SESSION_COLORS[sessionType];
  const cyclePosition = sessionsDone % 4;

  useEffect(() => {
    if (!isRunning) return;
    activateKeepAwakeAsync();
    return () => {
      deactivateKeepAwake();
    };
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning && remaining === 0) {
      setIsRunning(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (sessionType === 'work') {
        setSessionsDone((d) => d + 1);
      }
    }
  }, [isRunning, remaining, sessionType]);

  const switchSession = useCallback((type: SessionType) => {
    setIsRunning(false);
    setSessionType(type);
    setRemaining(DURATIONS[type]);
  }, []);

  const handleReset = () => {
    setIsRunning(false);
    setRemaining(DURATIONS[sessionType]);
  };

  const handlePlayPause = () => {
    if (remaining === 0) {
      setRemaining(DURATIONS[sessionType]);
      setIsRunning(true);
    } else {
      setIsRunning((v) => !v);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleSkip = () => {
    const nextType: SessionType =
      sessionType === 'work' ? (sessionsDone % 4 === 3 ? 'long' : 'short') : 'work';
    switchSession(nextType);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>Focus Timer</Text>
        <Text style={styles.pageSubtitle}>
          Ritme belajar 25 menit fokus dan jeda terukur
        </Text>
      </View>

      {/* Pemilih Durasi Sesi */}
      <View style={styles.sessionTabs}>
        {(['work', 'short', 'long'] as SessionType[]).map((t) => {
          const selected = sessionType === t;
          const label = t === 'work' ? 'Fokus 25m' : t === 'short' ? 'Jeda 5m' : 'Jeda 15m';
          return (
            <TouchableOpacity
              key={t}
              style={[
                styles.sessionTab,
                selected && {
                  backgroundColor: SESSION_COLORS[t],
                  borderColor: SESSION_COLORS[t],
                },
              ]}
              onPress={() => switchSession(t)}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text
                style={[
                  styles.sessionTabText,
                  selected && styles.sessionTabTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Fokus Utama: Lingkaran Hitung Mundur */}
      <View style={styles.timerContainer}>
        <ArcProgress percent={arcPercent} color={activeColor} />
        <View style={styles.timerOverlay}>
          <Text style={styles.sessionLabel}>{SESSION_LABELS[sessionType]}</Text>
          <Text style={styles.countdown}>{formatCountdown(remaining)}</Text>
          <Text style={styles.sessionStatus}>
            {isRunning ? 'Sedang berjalan' : remaining === 0 ? 'Sesi selesai' : 'Siap dimulai'}
          </Text>
        </View>
      </View>

      {/* Kontrol Utama */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.secondaryControlBtn}
          onPress={handleReset}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Reset timer"
        >
          <Ionicons name="refresh" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playBtn, { backgroundColor: activeColor }]}
          onPress={handlePlayPause}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={isRunning ? 'Jeda timer' : 'Mulai timer'}
        >
          <Ionicons
            name={isRunning ? 'pause' : remaining === 0 ? 'refresh' : 'play'}
            size={20}
            color={COLORS.textOnAccent}
          />
          <Text style={styles.playBtnText}>
            {isRunning ? 'Jeda' : remaining === 0 ? 'Ulangi' : 'Mulai Fokus'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryControlBtn}
          onPress={handleSkip}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Lewati ke sesi berikutnya"
        >
          <Ionicons name="play-skip-forward" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Indikator Siklus 4 Pomodoro */}
      <View style={styles.cycleCard}>
        <View style={styles.cycleHeader}>
          <Text style={styles.cycleTitle}>Siklus saat ini</Text>
          <Text style={styles.cycleSummary}>
            {sessionsDone} sesi ({sessionsDone * 25} menit)
          </Text>
        </View>

        <View style={styles.cycleDotsRow}>
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < cyclePosition || (sessionsDone > 0 && cyclePosition === 0);
            return (
              <View
                key={slot}
                style={[styles.cycleSegment, filled && styles.cycleSegmentFilled]}
              />
            );
          })}
        </View>

        <Text style={styles.cycleHint}>
          Setelah 4 sesi fokus selesai, ambil istirahat panjang 15 menit.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40, alignItems: 'center' },
  headerBlock: { width: '100%', marginBottom: 24 },
  pageTitle: { color: COLORS.textPrimary, fontSize: 26, fontWeight: '900' },
  pageSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  sessionTabs: { flexDirection: 'row', gap: 8, width: '100%', marginBottom: 32 },
  sessionTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionTabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  sessionTabTextActive: { color: COLORS.textOnAccent, fontWeight: '800' },
  timerContainer: {
    width: 224,
    height: 224,
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerOverlay: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  sessionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  countdown: {
    color: COLORS.textPrimary,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  sessionStatus: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 32,
    width: '100%',
  },
  secondaryControlBtn: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    flex: 1,
    maxWidth: 200,
    minHeight: 52,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  playBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '900',
  },
  cycleCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 18,
  },
  cycleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cycleTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  cycleSummary: {
    color: COLORS.accentText,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cycleDotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  cycleSegment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cycleSegmentFilled: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  cycleHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
