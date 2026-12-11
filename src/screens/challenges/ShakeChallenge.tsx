import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  AccessibilityInfo,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useShakeDetector } from '../../hooks/useShakeDetector';
import { getDifficultyConfig } from '../../utils/helpers';
import { COLORS, RADIUS } from '../../constants/theme';

const { width: W } = Dimensions.get('window');

interface Props {
  difficulty: 'easy' | 'medium' | 'hard';
  onComplete: () => void;
}

export default function ShakeChallenge({ difficulty, onComplete }: Props) {
  const config = getDifficultyConfig(difficulty);
  const total = config.shakeDuration;

  const [elapsed, setElapsed] = useState(0);
  const [isShaking, setIsShaking] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stoppedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  const phoneAnim = useRef(new Animated.Value(0)).current;

  const startPhoneShake = useCallback(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!reduced) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(phoneAnim, { toValue: 6, duration: 55, useNativeDriver: true }),
            Animated.timing(phoneAnim, { toValue: -6, duration: 55, useNativeDriver: true }),
          ])
        ).start();
      }
    });
  }, [phoneAnim]);

  const stopPhoneShake = useCallback(() => {
    phoneAnim.stopAnimation();
    Animated.timing(phoneAnim, { toValue: 0, duration: 90, useNativeDriver: true }).start();
  }, [phoneAnim]);

  const handleShake = useCallback(() => {
    if (stoppedTimerRef.current) {
      clearTimeout(stoppedTimerRef.current);
      stoppedTimerRef.current = null;
    }
    if (!isShaking) {
      setIsShaking(true);
      startPhoneShake();
    }
    stoppedTimerRef.current = setTimeout(() => {
      setIsShaking(false);
      stopPhoneShake();
    }, 450);
  }, [isShaking, startPhoneShake, stopPhoneShake]);

  const { sensorAvailable } = useShakeDetector({ onShake: handleShake, enabled: true });

  // Bersihkan timeout & animasi saat komponen unmount agar tidak memicu state update liar
  useEffect(() => {
    return () => {
      if (stoppedTimerRef.current) {
        clearTimeout(stoppedTimerRef.current);
        stoppedTimerRef.current = null;
      }
      phoneAnim.stopAnimation();
    };
  }, [phoneAnim]);

  // Timer guncangan hanya bertambah saat perangkat bergerak atau tombol simulasi ditekan
  useEffect(() => {
    if (isShaking) {
      intervalRef.current = setInterval(() => {
        setElapsed((prev) => Math.min(prev + 0.1, total));
      }, 100);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isShaking, total]);

  // Panggil onComplete di luar state updater tepat satu kali saat durasi tercapai
  useEffect(() => {
    if (elapsed >= total && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [elapsed, total, onComplete]);

  const progress = Math.min(elapsed / total, 1);
  const remaining = Math.max(0, total - elapsed).toFixed(1);

  return (
    <View style={styles.container}>
      {/* Header Tantangan */}
      <View style={styles.header}>
        <Text style={styles.missionTag}>Misi: Guncang Perangkat</Text>
        <Text style={styles.counterText}>{remaining}s</Text>
        <Text style={styles.subtitle}>
          Pertahankan guncangan hingga target {total} detik tercapai
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Area Sensor HUD Interaktif */}
      <View style={styles.hudCard}>
        <Animated.View
          style={[
            styles.phoneBezel,
            isShaking && styles.phoneBezelActive,
            {
              transform: [{ translateX: phoneAnim }],
            },
          ]}
        >
          <View style={styles.deviceSpeaker} />

          <View style={styles.sensorGraph}>
            <View style={[styles.signalBar, isShaking && styles.signalBarActive]} />
            <View
              style={[
                styles.signalBar,
                styles.signalBarTall,
                isShaking && styles.signalBarActive,
              ]}
            />
            <View style={[styles.signalBar, isShaking && styles.signalBarActive]} />
          </View>

          <Text style={styles.percentText}>{Math.round(progress * 100)}%</Text>
          <Text style={styles.percentSub}>Progres</Text>

          <View style={styles.deviceHomeBar} />
        </Animated.View>

        {/* Status Sensor */}
        <View
          style={[
            styles.statusPill,
            isShaking ? styles.statusPillActive : styles.statusPillIdle,
          ]}
        >
          <Ionicons
            name={isShaking ? 'pulse' : 'phone-portrait-outline'}
            size={15}
            color={isShaking ? COLORS.accentText : COLORS.textSecondary}
          />
          <Text
            style={[
              styles.statusText,
              isShaking ? styles.statusTextActive : styles.statusTextIdle,
            ]}
          >
            {isShaking ? 'Guncangan terdeteksi' : 'Gerakkan perangkat sekarang'}
          </Text>
        </View>

        {/* Tombol cadangan jika sensor tidak tersedia di emulator/web */}
        {!sensorAvailable && (
          <TouchableOpacity
            style={styles.fallbackBtn}
            onPress={handleShake}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Simulasi guncangan perangkat"
          >
            <Text style={styles.fallbackBtnText}>Ketuk Cepat (Mode Emulator)</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.footerBar}>
        <Text style={styles.hint}>
          Guncangkan perangkat secara konstan. Waktu akan terjeda jika gerakan tangan berhenti.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 12,
  },
  missionTag: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentText,
  },
  counterText: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  hudCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    width: W - 32,
    alignSelf: 'center',
  },
  phoneBezel: {
    width: 140,
    height: 210,
    borderRadius: 26,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  phoneBezelActive: {
    borderColor: COLORS.accentText,
  },
  deviceSpeaker: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderInteractive,
  },
  sensorGraph: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
  },
  signalBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  signalBarTall: {
    height: 28,
  },
  signalBarActive: {
    backgroundColor: COLORS.accent,
  },
  percentText: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  percentSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: -4,
  },
  deviceHomeBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderInteractive,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accentBorder,
  },
  statusPillIdle: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusTextActive: {
    color: COLORS.accentText,
  },
  statusTextIdle: {
    color: COLORS.textSecondary,
  },
  fallbackBtn: {
    marginTop: 14,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  footerBar: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  hint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
});
