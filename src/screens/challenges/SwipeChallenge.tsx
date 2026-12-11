import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PanResponder,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SwipeDirection } from '../../types/alarm';
import { generateSwipePattern, getDifficultyConfig } from '../../utils/helpers';
import { COLORS, RADIUS } from '../../constants/theme';

const { width: W } = Dimensions.get('window');
const SWIPE_THRESHOLD = 45;

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICON_MAP: Record<SwipeDirection, IconName> = {
  left: 'arrow-back',
  right: 'arrow-forward',
  up: 'arrow-up',
  down: 'arrow-down',
};

const LABEL_MAP: Record<SwipeDirection, string> = {
  left: 'Geser ke Kiri',
  right: 'Geser ke Kanan',
  up: 'Geser ke Atas',
  down: 'Geser ke Bawah',
};

interface Props {
  difficulty: 'easy' | 'medium' | 'hard';
  onComplete: () => void;
}

export default function SwipeChallenge({ difficulty, onComplete }: Props) {
  const config = getDifficultyConfig(difficulty);
  const [pattern] = useState(() => generateSwipePattern(config.swipeCount));
  const [currentIndex, setCurrentIndex] = useState(0);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerWrong = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 14, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -14, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start(() => {
      setCurrentIndex(0);
    });
  }, [shakeAnim]);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderRelease: (_, gestureState) => {
      const { dx, dy } = gestureState;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (absDx < SWIPE_THRESHOLD && absDy < SWIPE_THRESHOLD) return;

      let detected: SwipeDirection;
      if (absDx > absDy) {
        detected = dx > 0 ? 'right' : 'left';
      } else {
        detected = dy > 0 ? 'down' : 'up';
      }

      const expected = pattern[currentIndex];
      if (detected === expected) {
        const next = currentIndex + 1;
        if (next >= pattern.length) {
          onComplete();
        } else {
          setCurrentIndex(next);
        }
      } else {
        triggerWrong();
      }
    },
  });

  const current = pattern[currentIndex];
  const progress = currentIndex / pattern.length;

  return (
    <View style={styles.container}>
      {/* Header Tantangan */}
      <View style={styles.header}>
        <Text style={styles.missionTag}>Misi: Geser Pola Refleks</Text>
        <Text style={styles.counterText}>
          {currentIndex} / {pattern.length} Langkah
        </Text>
        <Text style={styles.subtitle}>
          Geser layar sesuai urutan arah panah target
        </Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Rangkaian Langkah */}
      <View style={styles.stepsRow}>
        {pattern.map((dir, i) => {
          const isDone = i < currentIndex;
          const isCurrent = i === currentIndex;

          return (
            <View
              key={i}
              style={[
                styles.stepChip,
                isDone && styles.stepChipDone,
                isCurrent && styles.stepChipCurrent,
              ]}
            >
              <Ionicons
                name={isDone ? 'checkmark' : ICON_MAP[dir]}
                size={16}
                color={
                  isDone
                    ? COLORS.success
                    : isCurrent
                      ? COLORS.accentText
                      : COLORS.textMuted
                }
              />
            </View>
          );
        })}
      </View>

      {/* Area Geser Interaktif */}
      <Animated.View
        style={[styles.swipeArea, { transform: [{ translateX: shakeAnim }] }]}
        {...panResponder.panHandlers}
      >
        <View style={styles.targetBezel}>
          <Ionicons name={ICON_MAP[current]} size={68} color={COLORS.textPrimary} />
          <View style={styles.labelBadge}>
            <Text style={styles.labelText}>{LABEL_MAP[current]}</Text>
          </View>
        </View>

        {currentIndex + 1 < pattern.length ? (
          <View style={styles.nextHintContainer}>
            <Text style={styles.nextHintLabel}>Langkah berikutnya</Text>
            <View style={styles.nextHintRow}>
              <Ionicons
                name={ICON_MAP[pattern[currentIndex + 1]]}
                size={15}
                color={COLORS.textSecondary}
              />
              <Text style={styles.nextHintValue}>
                {LABEL_MAP[pattern[currentIndex + 1]]}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.nextHintContainer}>
            <Text style={styles.nextHintLabel}>Status</Text>
            <Text style={styles.nextHintValue}>Langkah terakhir</Text>
          </View>
        )}
      </Animated.View>

      <View style={styles.footerBar}>
        <Text style={styles.hint}>
          Geser jari pada kotak di atas. Jika arah salah, urutan langkah akan diulang.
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
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  stepsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  stepChip: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepChipDone: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.success,
  },
  stepChipCurrent: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accentText,
  },
  swipeArea: {
    flex: 1,
    width: W - 32,
    alignSelf: 'center',
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  targetBezel: {
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 2,
    borderColor: COLORS.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBadge: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.accentSoft,
  },
  labelText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  nextHintContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  nextHintLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  nextHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  nextHintValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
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
