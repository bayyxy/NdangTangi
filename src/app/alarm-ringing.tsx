import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  BackHandler,
  AccessibilityInfo,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useAlarmStore } from '../store/alarmStore';
import TapChallenge from '../screens/challenges/TapChallenge';
import SwipeChallenge from '../screens/challenges/SwipeChallenge';
import ShakeChallenge from '../screens/challenges/ShakeChallenge';
import PoseChallenge from '../screens/challenges/PoseChallenge';
import { formatTime } from '../utils/helpers';
import { COLORS, RADIUS } from '../constants/theme';

export default function AlarmRingingScreen() {
  const { activeAlarm, alarms, setActiveAlarm, toggleAlarm } = useAlarmStore();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const completedRef = useRef(false);
  const [now, setNow] = useState(() => new Date());

  const alarm = alarms.find((a) => a.id === activeAlarm?.alarmId);

  const startPulse = useCallback(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.04, duration: 650, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 650, useNativeDriver: true }),
        ])
      ).start();
    });
  }, [pulseAnim]);

  useEffect(() => {
    if (!alarm) {
      if (!completedRef.current) {
        router.replace('/(tabs)');
      }
      return;
    }

    let keepAwakeActive = false;
    startPulse();
    activateKeepAwakeAsync()
      .then(() => {
        keepAwakeActive = true;
      })
      .catch(() => {});

    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);

    return () => {
      sub.remove();
      clearInterval(clockTimer);
      pulseAnim.stopAnimation();
      if (keepAwakeActive) {
        deactivateKeepAwake().catch(() => {});
      }
    };
  }, [alarm, pulseAnim, startPulse]);

  const handleChallengeComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (alarm && alarm.repeatDays.length === 0) {
      await toggleAlarm(alarm.id);
    }
    await setActiveAlarm(null);
    router.replace('/briefing');
  }, [alarm, setActiveAlarm, toggleAlarm]);

  if (!alarm) {
    return null;
  }

  const timeStr = formatTime(now.getHours(), now.getMinutes());

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      {/* Header Alarm Berdering */}
      <View style={styles.topBanner}>
        <View style={styles.urgentTag}>
          <Ionicons name="notifications-outline" size={14} color={COLORS.dangerText} />
          <Text style={styles.urgentTagText}>Alarm sedang berdering</Text>
        </View>

        <Animated.View style={[styles.clockSection, { transform: [{ scale: pulseAnim }] }]}>
          <Text style={styles.clock}>{timeStr}</Text>
          <Text style={styles.alarmLabel}>{alarm.label || 'Waktu Bangun'}</Text>
        </Animated.View>

        <Text style={styles.instructionText}>
          Selesaikan misi di bawah untuk menonaktifkan dering alarm.
        </Text>
      </View>

      {/* Area Misi Tantangan */}
      <View style={styles.challengeArea}>
        {alarm.challenge.type === 'tap' && (
          <TapChallenge
            difficulty={alarm.challenge.difficulty}
            onComplete={handleChallengeComplete}
          />
        )}
        {alarm.challenge.type === 'swipe' && (
          <SwipeChallenge
            difficulty={alarm.challenge.difficulty}
            onComplete={handleChallengeComplete}
          />
        )}
        {alarm.challenge.type === 'shake' && (
          <ShakeChallenge
            difficulty={alarm.challenge.difficulty}
            onComplete={handleChallengeComplete}
          />
        )}
        {alarm.challenge.type === 'pose' && (
          <PoseChallenge
            difficulty={alarm.challenge.difficulty}
            onComplete={handleChallengeComplete}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBanner: {
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surfaceRecessed,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  urgentTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    gap: 6,
    marginBottom: 8,
  },
  urgentTagText: {
    color: COLORS.dangerText,
    fontSize: 12,
    fontWeight: '800',
  },
  clockSection: {
    alignItems: 'center',
    marginVertical: 4,
  },
  clock: {
    fontSize: 64,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  alarmLabel: {
    fontSize: 15,
    color: COLORS.accentText,
    fontWeight: '800',
    marginTop: 2,
  },
  instructionText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  challengeArea: {
    flex: 1,
  },
});
